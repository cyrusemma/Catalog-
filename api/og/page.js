import { createClient } from '@supabase/supabase-js'

// Plain HTML copies of the home, shop and "sell" pages for search engines and
// AI assistants (ChatGPT, Claude, Perplexity...), which read pages without
// running the site's code and would otherwise see an empty page. vercel.json
// sends only crawler user agents here; people get the normal site. Everything
// shown is public: published products, approved shops, categories.

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

const esc = (s) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

async function rows(query) {
  try {
    const { data, error } = await query
    return error ? [] : data || []
  } catch {
    return []
  }
}

export const PAGES = {
  home: {
    path: '/',
    title: 'Catalog: shop local stores in Ghana and order on WhatsApp',
    description:
      'Shop fashion, electronics, beauty and more from independent sellers in Ghana. Add to your cart, then send your order straight to the seller on WhatsApp. Sellers can open their own online shop for free.',
  },
  shop: {
    path: '/shop',
    title: 'Shop all products | Catalog',
    description:
      'Browse fashion, shoes, bags, electronics, beauty and lifestyle products from sellers in Ghana. Order on WhatsApp.',
  },
  sell: {
    path: '/sell',
    title: 'Create your own online shop for free | Catalog',
    description:
      'Open a free online shop on Catalog: your own shop link and design, your products, and orders sent straight to your WhatsApp. Made for sellers in Ghana.',
  },
}

export default async function handler(req, res) {
  const page = PAGES[req.query.page] || PAGES.home
  const site = (process.env.VITE_SITE_URL || `https://${req.headers.host}`).replace(/\/$/, '')
  const url = site + page.path

  const [categories, stores, products] = await Promise.all([
    rows(supabase.from('categories').select('name, slug').is('parent_id', null).order('sort_order')),
    rows(supabase.from('stores').select('name, slug, tagline').eq('approval_status', 'approved').order('created_at', { ascending: false }).limit(50)),
    rows(supabase.from('products').select('id, title, selling_price, category').eq('is_published', true).order('created_at', { ascending: false }).limit(page === PAGES.shop ? 200 : 40)),
  ])

  const categoryList = categories.length
    ? `<h2>Categories</h2><ul>${categories.map((c) => `<li><a href="${site}/shop/${esc(encodeURIComponent(c.slug))}">${esc(c.name)}</a></li>`).join('')}</ul>`
    : ''
  const productList = products.length
    ? `<h2>${page === PAGES.shop ? 'Products' : 'New products'}</h2><ul>${products.map((p) => `<li><a href="${site}/product/${esc(p.id)}">${esc(p.title)}</a> · GH₵ ${esc(p.selling_price)}${p.category ? ` · ${esc(p.category)}` : ''}</li>`).join('')}</ul>`
    : ''
  const storeList = stores.length
    ? `<h2>Shops on Catalog</h2><ul>${stores.map((s) => `<li><a href="${site}/s/${esc(encodeURIComponent(s.slug))}">${esc(s.name)}</a></li>`).join('')}</ul>`
    : ''

  const intro = page === PAGES.sell
    ? `<p>Catalog lets anyone in Ghana open an online shop for free. You get your own shop link, a design editor with ready-made templates, a product list with sizes, colours and prices, and every order arrives on your WhatsApp. Customers add products to a cart and send the order to you in one message.</p>
       <p><a href="${site}/sell">Open your free shop</a></p>`
    : `<p>Catalog is an online marketplace for independent sellers in Ghana. Shoppers browse products, add them to a cart and send the order to the seller on WhatsApp. Payment and delivery are arranged with the seller. Anyone can <a href="${site}/sell">open their own online shop for free</a>.</p>
       <p>Catalog also sells MTN, Telecel and AirtelTigo data bundles: <a href="${site}/data">buy data</a>.</p>`

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      { '@type': 'WebSite', name: 'Catalog', url: site + '/', potentialAction: { '@type': 'SearchAction', target: `${site}/shop?q={search_term_string}`, 'query-input': 'required name=search_term_string' } },
      { '@type': 'Organization', name: 'Catalog', url: site + '/', logo: `${site}/pwa-512x512.png`, areaServed: 'GH' },
    ],
  }

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>${esc(page.title)}</title>
    <meta name="description" content="${esc(page.description)}" />
    <link rel="canonical" href="${esc(url)}" />
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${esc(page.title)}" />
    <meta property="og:description" content="${esc(page.description)}" />
    <meta property="og:url" content="${esc(url)}" />
    <meta property="og:image" content="${site}/pwa-512x512.png" />
    <meta property="og:site_name" content="Catalog" />
    <script type="application/ld+json">${JSON.stringify(schema).replace(/</g, '\\u003c')}</script>
    <script>if (location.pathname.indexOf('/api/') === 0) location.replace(${JSON.stringify(url)})</script>
  </head>
  <body>
    <header><a href="${site}/">Catalog</a> · <a href="${site}/shop">Shop</a> · <a href="${site}/sell">Open a free shop</a> · <a href="${site}/data">Buy data</a></header>
    <main>
      <h1>${esc(page.title.split(' | ')[0])}</h1>
      <p>${esc(page.description)}</p>
      ${intro}
      ${categoryList}
      ${productList}
      ${storeList}
    </main>
  </body>
</html>`

  res.setHeader('Cache-Control', 's-maxage=3600, stale-while-revalidate=86400')
  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  return res.status(200).send(html)
}
