import { createClient } from '@supabase/supabase-js'

// Uses the service role key so it bypasses RLS — safe here because this
// endpoint only emits public-safe fields (name, tagline, logo).
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
)

// HTML-escape user-controlled strings before injecting into the page template.
// Without this, a store name containing < or " could break the markup or
// inject script tags.
const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const isSafeImageUrl = (url) => {
  try {
    const u = new URL(url)
    return u.protocol === 'https:' || u.protocol === 'http:'
  } catch {
    return false
  }
}

export default async function handler(req, res) {
  const { slug } = req.query

  const { data: store, error } = await supabase
    .from('stores')
    .select('id, name, tagline, logo_url, business_category')
    .eq('slug', slug)
    .eq('approval_status', 'approved')
    .single()

  if (error || !store) {
    return res.status(404).send('Store not found')
  }

  const siteUrl = process.env.VITE_SITE_URL || `https://${req.headers.host}`

  const title = store.name || 'Catalog Store'
  const description = store.tagline && !/^discover amazing products/i.test(store.tagline)
    ? store.tagline
    : `Shop ${store.name} on Catalog. Browse products and order on WhatsApp.`
  const { data: products } = await supabase
    .from('products')
    .select('id, title, selling_price')
    .eq('store_id', store.id)
    .eq('is_published', true)
    .order('created_at', { ascending: false })
    .limit(60)
  const list = products || []
  
  const image = store.logo_url && isSafeImageUrl(store.logo_url) 
    ? store.logo_url 
    : `${siteUrl}/favicon.svg`
    
  const url = `${siteUrl}/s/${slug}`

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    <link rel="canonical" href="${esc(url)}" />

    <!-- Open Graph (WhatsApp, Facebook, LinkedIn, Telegram) -->
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    <meta property="og:image" content="${esc(image)}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:url" content="${esc(url)}" />
    <meta property="og:site_name" content="${esc(title)}" />

    <!-- Twitter Card -->
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:title" content="${esc(title)}" />
    <meta name="twitter:description" content="${esc(description)}" />
    <meta name="twitter:image" content="${esc(image)}" />

    <script type="application/ld+json">${JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'Store',
      name: title,
      description,
      url,
      image,
    }).replace(/</g, '\\u003c')}</script>

    <!-- People who open /api/og/... directly go to the real page. Crawlers
         reach this HTML at the shop's own URL, so they stay and read it. -->
    <script>if (location.pathname.indexOf('/api/') === 0) location.replace(${JSON.stringify(url)})</script>
  </head>
  <body>
    <!-- A plain copy of the shop page for search engines and AI assistants,
         which read pages without running the site's code. -->
    <header><a href="${esc(siteUrl)}/">Catalog</a> · <a href="${esc(siteUrl)}/shop">All products</a></header>
    <main>
      <h1>${esc(title)}</h1>
      <p>${esc(description)}</p>
      ${store.business_category ? `<p>Sells: ${esc(store.business_category)}</p>` : ''}
      <p>Order on WhatsApp. Payment and delivery are arranged with the seller.</p>
      ${list.length
        ? `<h2>Products</h2><ul>${list.map((p) => `<li><a href="${esc(siteUrl)}/product/${esc(p.id)}">${esc(p.title)}</a> · GH₵ ${esc(p.selling_price)}</li>`).join('')}</ul>`
        : '<p>This shop has not added products yet.</p>'}
    </main>
  </body>
</html>`

  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400')
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  return res.status(200).send(html)
}
