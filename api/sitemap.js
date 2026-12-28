import { createClient } from '@supabase/supabase-js'

// The sitemap Google and Bing read: every public page, built fresh from the
// database (cached for an hour), so new products and shops are listed without
// anyone editing a file. Served at /sitemap.xml through a rewrite in vercel.json.
// Only public rows are read: published products, posts and pages, approved shops.

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

const STATIC_PAGES = [
  ['/', 'daily', '1.0'],
  ['/shop', 'daily', '0.9'],
  ['/sell', 'monthly', '0.8'],
  ['/data', 'weekly', '0.6'],
  ['/blog', 'weekly', '0.6'],
  ['/about', 'monthly', '0.5'],
  ['/faq', 'monthly', '0.5'],
  ['/feedback', 'yearly', '0.3'],
  ['/terms', 'yearly', '0.2'],
  ['/privacy', 'yearly', '0.2'],
]

const xmlEsc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&apos;')

const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : null)

// A failed query leaves its part out instead of breaking the whole sitemap.
async function rows(query) {
  try {
    const { data, error } = await query
    return error ? [] : data || []
  } catch {
    return []
  }
}

export default async function handler(req, res) {
  const site = (process.env.VITE_SITE_URL || `https://${req.headers.host}`).replace(/\/$/, '')

  const [products, stores, categories, posts, pages] = await Promise.all([
    rows(supabase.from('products').select('id, updated_at, created_at').eq('is_published', true).limit(5000)),
    rows(supabase.from('stores').select('slug, created_at').eq('approval_status', 'approved')),
    rows(supabase.from('categories').select('id, slug, parent_id')),
    rows(supabase.from('blog_posts').select('slug, updated_at, published_at').eq('is_published', true)),
    rows(supabase.from('custom_pages').select('slug, updated_at').eq('is_published', true)),
  ])

  const urls = STATIC_PAGES.map(([path, freq, priority]) => ({ loc: site + path, freq, priority }))

  const bySlug = new Map(categories.map((c) => [c.id, c]))
  for (const c of categories) {
    if (!c.slug) continue
    const parent = c.parent_id ? bySlug.get(c.parent_id) : null
    const path = parent ? `/shop/${parent.slug}/${c.slug}` : `/shop/${c.slug}`
    urls.push({ loc: site + path, freq: 'daily', priority: parent ? '0.6' : '0.7' })
  }
  for (const s of stores) {
    if (s.slug) urls.push({ loc: `${site}/s/${encodeURIComponent(s.slug)}`, freq: 'daily', priority: '0.7' })
  }
  for (const p of products) {
    urls.push({ loc: `${site}/product/${p.id}`, lastmod: day(p.updated_at || p.created_at), freq: 'weekly', priority: '0.6' })
  }
  for (const p of posts) {
    if (p.slug) urls.push({ loc: `${site}/blog/${encodeURIComponent(p.slug)}`, lastmod: day(p.updated_at || p.published_at), freq: 'monthly', priority: '0.5' })
  }
  for (const p of pages) {
    if (p.slug) urls.push({ loc: `${site}/p/${encodeURIComponent(p.slug)}`, lastmod: day(p.updated_at), freq: 'monthly', priority: '0.4' })
  }

  const body = urls
    .map((u) => `  <url>\n    <loc>${xmlEsc(u.loc)}</loc>\n${u.lastmod ? `    <lastmod>${u.lastmod}</lastmod>\n` : ''}    <changefreq>${u.freq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`)
    .join('\n')

  res.setHeader('Content-Type', 'application/xml; charset=utf-8')
  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400')
  return res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`)
}
