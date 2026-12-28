/**
 * Shop page for the liquid glass templates and the Editorial, Bold and
 * After dark styles. Same data, sections and editor as the classic StorePage.
 */
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { sizedImage } from '../lib/imageSize'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowRight, MagnifyingGlass, Plus, Sparkle, WhatsappLogo } from '@phosphor-icons/react'
import Image from '../components/ui/Image'
import { useCurrencyFormatter } from '../hooks/useCurrencyFormatter'
import { effectivePrice } from '../lib/utils'
import { useCartStore } from '../store/cartStore'
import type { Product } from '../types'
import { sectionImage, type Section } from './design'
import { About, Banner, Contact, Gallery, Faq, Heading, Hint, Hours, soldOut, stripHtml, waLink, type Ctx, type StorePageProps } from './StorePage'
import { Backdrop, FlatHeader, GlassHeader, GlassTabBar, Go, MiniFooter, StoreMenu, useCartCount, useImmersiveScope } from './immersiveShared'

const needsChoice = (p: Product) => !!(p.variants?.length || p.sizes?.length || p.colors?.length)
const subtitle = (p: Product) => p.variants?.[0]?.name || p.brand || p.category || ''
const productPath = (ctx: Ctx, p: Product) => `/s/${ctx.store.slug}/product/${p.id}`
const cover = '[&>img]:object-cover'

/** "+" adds simple products straight to the cart; ones with sizes or variants open first. */
function AddButton({ ctx, product, className }: { ctx: Ctx; product: Product; className: string }) {
  const addItem = useCartStore(s => s.addItem)
  if (soldOut(product)) return null
  if (needsChoice(product) || ctx.preview) {
    return (
      <Go to={productPath(ctx, product)} preview={ctx.preview} aria-label={`Choose options for ${product.title}`} className={className}>
        <Plus size={16} weight="bold" />
      </Go>
    )
  }
  return (
    <button type="button" onClick={() => addItem(product)} aria-label={`Add ${product.title} to cart`} className={className}>
      <Plus size={16} weight="bold" />
    </button>
  )
}

export function Card({ ctx, product }: { ctx: Ctx; product: Product }) {
  const { t } = ctx
  const img = product.images?.[0]
  const out = soldOut(product)
  const photo = img ? <Image src={img} sizes="(min-width: 1024px) 25vw, 50vw" alt={product.title} className={`w-full h-full ${cover} ${out ? 'opacity-60' : ''}`} /> : null
  const link = { to: productPath(ctx, product), preview: ctx.preview }
  const display = { fontFamily: 'var(--sf-display)' }

  if (t.family === 'glass') {
    return (
      <article className="g-card g-press h-full flex flex-col p-2.5" style={{ borderRadius: 'var(--sf-radius)' }}>
        <Go {...link} className="block">
          <div className="overflow-hidden bg-white/10" style={{ aspectRatio: t.imageRatio, borderRadius: 14 }}>{photo}</div>
          <h3 className="mt-2.5 px-1 text-sm font-semibold leading-snug line-clamp-2">{product.title}</h3>
          {subtitle(product) && <p className="px-1 mt-0.5 text-xs text-[var(--sf-muted)] truncate">{subtitle(product)}</p>}
        </Go>
        <div className="mt-auto pt-2 px-1 flex items-center justify-between gap-2 min-h-[44px]">
          <span className="text-sm font-bold whitespace-nowrap">{out ? 'Sold out' : ctx.price(product)}</span>
          <AddButton ctx={ctx} product={product} className="w-9 h-9 rounded-full flex items-center justify-center flex-shrink-0 bg-[var(--sf-accent)] text-[var(--sf-accent-ink)]" />
        </div>
      </article>
    )
  }
  if (t.family === 'bold') {
    return (
      <article className="b-box bg-white text-[#0f0f0f] flex flex-col h-full">
        <Go {...link} className="block">
          <div className="border-b-2 border-[#0f0f0f] bg-[#DDF3D0]" style={{ aspectRatio: t.imageRatio }}>{photo}</div>
          <div className="p-3 pb-0">
            <h3 className="text-[13px] uppercase leading-tight line-clamp-2" style={display}>{product.title}</h3>
            {subtitle(product) && <p className="mt-1 text-xs text-[#3F3B2A] truncate">{subtitle(product)}</p>}
          </div>
        </Go>
        <div className="mt-auto p-3 flex items-center justify-between gap-2">
          <span className="border-2 border-[#0f0f0f] bg-[var(--sf-accent)] text-[var(--sf-accent-ink)] px-2 py-1 text-xs font-bold">{out ? 'Sold out' : ctx.price(product)}</span>
          <AddButton ctx={ctx} product={product} className="w-9 h-9 flex items-center justify-center flex-shrink-0 bg-[#0f0f0f] text-white" />
        </div>
      </article>
    )
  }
  if (t.family === 'atelier') {
    return (
      <Go {...link} className="block">
        <div className="bg-[var(--sf-surface)] overflow-hidden" style={{ aspectRatio: t.imageRatio }}>{photo}</div>
        <div className="mt-2.5 flex items-baseline justify-between gap-2">
          <h3 className="text-lg leading-tight" style={display}>{product.title}</h3>
          <span className="text-xs whitespace-nowrap text-[var(--sf-accent)]">{out ? 'Sold out' : ctx.price(product)}</span>
        </div>
      </Go>
    )
  }
  return (
    <Go {...link} className="block">
      <div className="bg-[var(--sf-surface)] overflow-hidden" style={{ aspectRatio: t.imageRatio }}>{photo}</div>
      <h3 className="mt-2.5 text-lg leading-tight" style={display}>{product.title}</h3>
      {subtitle(product) && <p className="mt-0.5 text-xs text-[var(--sf-muted)]">{subtitle(product)}</p>}
      <p className="mt-1 text-sm font-semibold">{out ? 'Sold out' : ctx.price(product)}</p>
    </Go>
  )
}

function ServiceRow({ ctx, product }: { ctx: Ctx; product: Product }) {
  const link = { to: productPath(ctx, product), preview: ctx.preview }
  const desc = stripHtml(product.description)
  return (
    <article className="g-card p-3 flex items-center gap-3.5" style={{ borderRadius: 'var(--sf-radius)' }}>
      {product.images?.[0] && <img src={sizedImage(product.images[0], 200)} alt="" loading="lazy" className="w-16 h-16 rounded-[14px] object-cover flex-shrink-0" />}
      <Go {...link} className="block min-w-0 flex-1">
        <h3 className="font-semibold leading-snug">{product.title}</h3>
        {desc && <p className="mt-0.5 text-xs text-[var(--sf-muted)] line-clamp-2">{desc}</p>}
      </Go>
      <div className="text-right flex-shrink-0">
        <p className="text-sm font-bold mb-1.5">{ctx.price(product)}</p>
        {soldOut(product) ? (
          <span className="text-xs text-[var(--sf-muted)]">Unavailable</span>
        ) : (
          <Go {...link} aria-label={`Book ${product.title}`} className="inline-flex items-center h-9 px-4 rounded-full text-[13px] font-semibold bg-[var(--sf-accent)] text-[var(--sf-accent-ink)]">Book</Go>
        )}
      </div>
    </article>
  )
}

/** Cards come into focus one after another when they scroll into view (optional). */
function Reveal({ on, i, children }: { on: boolean; i: number; children: ReactNode }) {
  const reduce = useReducedMotion()
  if (!on || reduce) return <div className="h-full">{children}</div>
  return (
    <motion.div
      className="h-full"
      initial={{ opacity: 0, filter: 'blur(12px)' }}
      whileInView={{ opacity: 1, filter: 'blur(0px)' }}
      viewport={{ once: true }}
      transition={{ duration: 0.28, delay: (i % 4) * 0.04, ease: 'easeOut' }}
    >
      {children}
    </motion.div>
  )
}

export default function ImmersiveStore({ design, store, products, loading = false, preview = false, forceMode, belowHero }: StorePageProps) {
  const { t, scope, css, options } = useImmersiveScope(design, forceMode)
  const formatPrice = useCurrencyFormatter()
  const rootRef = useRef<HTMLDivElement>(null)
  const catalogRef = useRef<HTMLElement>(null)
  const [menu, setMenu] = useState(false)
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const reduce = useReducedMotion()
  const count = useCartCount(products, preview)

  const ctx: Ctx = { t, store, products: products || [], loading, preview, formatPrice, price: p => formatPrice(effectivePrice(p)).replace(/\.00$/, '') }
  const glass = t.family === 'glass'
  const bold = t.family === 'bold'
  const booking = t.products === 'services'

  const visible = design.sections.filter(x => !x.hidden)
  const hero = visible.find(x => x.type === 'hero')
  const notice = visible.find(x => x.type === 'notice')?.props.text
  const body = visible.filter(x => x.type !== 'hero' && x.type !== 'notice')
  const showSearch = !!body.find(x => x.type === 'catalog')?.props.showSearch

  const categories = useMemo(() => ['All', ...new Set((products || []).map(p => p.category).filter(Boolean))], [products])
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    return (products || []).filter(p => (cat === 'All' || p.category === cat)
      && (!needle || [p.title, p.category, p.brand].some(v => v?.toLowerCase().includes(needle))))
  }, [products, q, cat])
  const filtering = !!q.trim() || cat !== 'All'
  const clear = () => { setQ(''); setCat('All') }

  const behavior: ScrollBehavior = reduce ? 'auto' : 'smooth'
  const toCatalog = () => catalogRef.current?.scrollIntoView({ behavior, block: 'start' })
  const toTop = () => { clear(); rootRef.current?.ownerDocument.defaultView?.scrollTo({ top: 0, behavior }) }

  const headline = hero?.props.headline || store.name
  const sub = hero?.props.subtext || store.tagline || ''
  const image = sectionImage(hero?.props.image, store.hero_images?.[0] || t.photo)
  const heroId = { 'data-section-id': hero?.id }
  const noticeId = { 'data-section-id': visible.find(x => x.type === 'notice')?.id }

  const chipCls = (on: boolean) => glass
    ? `rounded-full ${on ? 'border border-transparent bg-[var(--sf-accent)] text-[var(--sf-accent-ink)]' : 'g-pill'}`
    : bold ? `uppercase border-2 border-[#0f0f0f] ${on ? 'bg-[#0f0f0f] text-white' : 'bg-white text-[#0f0f0f]'}`
    : `border ${on ? 'bg-[var(--sf-text)] text-[var(--sf-bg)] border-[var(--sf-text)]' : 'border-[var(--sf-border)]'}`

  const chips = categories.length > 2 && (
    <div className="g-noscroll flex gap-2 overflow-x-auto -mx-4 px-4 pb-1">
      {categories.map(c => (
        <button key={c} type="button" aria-pressed={c === cat} onClick={() => { setCat(c); toCatalog() }}
          className={`g-press flex-shrink-0 h-10 px-4 text-[13px] font-semibold ${chipCls(c === cat)}`}>{c}</button>
      ))}
    </div>
  )

  const search = showSearch && (
    <form role="search" onSubmit={e => { e.preventDefault(); toCatalog() }}
      className={`flex items-center gap-2.5 ${glass ? 'g-pill h-[52px] rounded-full pl-4 pr-1.5' : `h-12 pl-3.5 pr-1 bg-[var(--sf-surface)] ${bold ? 'b-box text-[#0f0f0f]' : 'border border-[var(--sf-border)]'}`}`}>
      <MagnifyingGlass size={18} className="flex-shrink-0" />
      <input value={q} onChange={e => setQ(e.target.value)} aria-label={`Search ${store.name}`} placeholder={booking ? 'Search services' : 'Search products'}
        className={`flex-1 min-w-0 h-full bg-transparent border-0 outline-none text-base sm:text-sm ${glass ? 'text-white placeholder:text-white/80' : 'placeholder:text-[var(--sf-muted)]'}`} />
      <button type="submit" aria-label="Search" className={`w-10 h-10 flex items-center justify-center flex-shrink-0 ${glass ? 'rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-ink)]' : ''}`}>
        <ArrowRight size={16} weight="bold" />
      </button>
    </form>
  )

  const titleCls = glass ? 'text-2xl leading-tight' : bold ? 'text-3xl leading-none' : 'text-3xl leading-tight italic'
  const smallLink = `flex-shrink-0 h-10 text-[13px] font-semibold ${bold ? 'b-box b-press bg-white text-[#0f0f0f] px-3' : 'text-[var(--g-accent-text)]'}`

  const renderSection = (section: Section) => {
    switch (section.type) {
      case 'featured': {
        if (filtering) return null
        const items = ctx.products.filter(p => p.is_featured)
        if (!items.length) return preview ? <Hint>Products you mark as featured appear here.</Hint> : null
        return (
          <section className={glass ? 'pt-4' : 'pt-10'}>
            <div className="px-4 flex items-center justify-between gap-3 mb-3">
              <Heading ctx={ctx} className={titleCls}>{section.props.title}</Heading>
              <button type="button" onClick={toCatalog} className={smallLink}>See all</button>
            </div>
            <div className="g-noscroll flex gap-3 overflow-x-auto snap-x px-4 scroll-px-4 pb-2">
              {items.map((p, i) => (
                <div key={p.id} className="snap-start flex-shrink-0 w-[44%] sm:w-[30%] lg:w-[22%]">
                  <Reveal on={options.blurIn && glass} i={i}><Card ctx={ctx} product={p} /></Reveal>
                </div>
              ))}
            </div>
          </section>
        )
      }
      case 'catalog':
        return (
          <section ref={catalogRef} id="sf-catalog" className={`px-4 scroll-mt-4 ${glass ? 'pt-6' : 'pt-10'}`}>
            <div className="flex items-center justify-between gap-3 mb-4">
              <Heading ctx={ctx} className={titleCls}>
                {q.trim() ? `Results for “${q.trim()}”` : cat !== 'All' ? cat : section.props.title || 'Products'}
              </Heading>
              {filtering && <button type="button" onClick={clear} className={smallLink}>Show all</button>}
            </div>
            {!glass && !bold && <div className="space-y-3 mb-5">{search}{chips}</div>}
            {loading ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3" aria-busy="true">
                {[0, 1, 2, 3].map(i => <div key={i} className="aspect-[3/4] bg-[var(--sf-surface)] animate-pulse" style={{ borderRadius: 'var(--sf-radius)' }} />)}
              </div>
            ) : !list.length ? (
              <p className="py-12 text-center text-[var(--sf-muted)]">
                {filtering ? 'Nothing matches that. Try another word or category.'
                  : preview ? `Your ${booking ? 'services' : 'products'} appear here once you add them.`
                  : `No ${booking ? 'services' : 'products'} yet. Check back soon.`}
              </p>
            ) : booking ? (
              <div className="grid lg:grid-cols-2 gap-3">
                {list.map((p, i) => <Reveal key={p.id} on={options.blurIn} i={i}><ServiceRow ctx={ctx} product={p} /></Reveal>)}
              </div>
            ) : (
              <div className={`grid grid-cols-2 lg:grid-cols-4 ${glass ? 'gap-3' : bold ? 'gap-4' : 'gap-x-3 gap-y-7'}`}>
                {list.map((p, i) => <Reveal key={p.id} on={options.blurIn && glass} i={i}><Card ctx={ctx} product={p} /></Reveal>)}
              </div>
            )}
          </section>
        )
      case 'about': return <About ctx={ctx} section={section} />
      case 'banner': return <Banner ctx={ctx} section={section} />
      case 'gallery': return <Gallery ctx={ctx} section={section} />
      case 'hours': return <Hours ctx={ctx} section={section} />
      case 'faq': return <Faq ctx={ctx} section={section} />
      case 'contact': return <Contact ctx={ctx} section={section} />
      default: return null
    }
  }
  const sections = body.map(x => <div key={x.id} data-section={x.type} data-section-id={x.id}>{renderSection(x)}</div>)
  const menuPanel = <StoreMenu open={menu} onClose={() => setMenu(false)} store={store} preview={preview} onBrowse={toCatalog} />
  const root = `g-scope ${scope} relative min-h-dvh text-[var(--sf-text)]`

  if (glass) {
    return (
      <div ref={rootRef} className={root}>
        <style>{css}</style>
        <Backdrop t={t} image={image} parallax={options.parallax} rootRef={rootRef} />
        <GlassHeader store={store} preview={preview} count={count} onMenu={() => setMenu(true)} />
        <main className="relative z-10">
          <div {...heroId} className="max-w-6xl mx-auto px-4 pt-5 pb-5 text-white md:pt-16 md:pb-10">
            {notice && (
              <p {...noticeId} className="g-pill inline-flex items-center gap-1.5 min-h-[32px] py-1 px-3.5 rounded-full text-xs font-semibold">
                <Sparkle size={13} weight="fill" className="flex-shrink-0" /> {notice}
              </p>
            )}
            <Heading ctx={ctx} as="h1" className="mt-4 text-[2.6rem] md:text-7xl leading-[1.04] max-w-[14ch] text-balance whitespace-pre-line break-words [text-shadow:0_2px_24px_rgb(0_0_0/0.35)]">{headline}</Heading>
            {sub && <p className="mt-3 text-[15px] md:text-lg leading-relaxed text-white/90 max-w-[34ch]">{sub}</p>}
            <div className="mt-6 space-y-3 md:max-w-xl">{search}{chips}</div>
          </div>
          <div className="g-sheet rounded-t-[30px] max-w-6xl mx-auto pb-28 min-h-[60vh]">
            <div aria-hidden="true" className="pt-2.5 flex justify-center"><span className="w-10 h-1 rounded-full bg-current opacity-25" /></div>
            {belowHero}
            {sections}
            <MiniFooter store={store} preview={preview} />
          </div>
        </main>
        <GlassTabBar store={store} preview={preview} spring={options.springBar} booking={booking} onHome={toTop} onBrowse={toCatalog} />
        {menuPanel}
      </div>
    )
  }

  const photoHint = preview && !image ? <Hint>Add a photo here. This design looks best with one strong picture.</Hint> : null
  const [firstLine, ...otherLines] = headline.split('\n')
  const button = hero?.props.buttonLabel
  const wa = waLink(store, `Hi ${store.name}, I have a question.`)

  return (
    <div ref={rootRef} className={`${root} bg-[var(--sf-bg)] ${bold ? 'b-sections' : ''}`}>
      <style>{css}</style>
      <FlatHeader t={t} store={store} preview={preview} count={count} onMenu={() => setMenu(true)} overlay={t.family === 'atelier' && !!image} />
      <main className="max-w-6xl mx-auto pb-10">
        {t.family === 'editorial' && (
          <section {...heroId} className="px-4 md:grid md:grid-cols-2 md:gap-10 md:items-end md:pt-8">
            <div>
              {notice && <p {...noticeId} className="pt-3 text-xs text-[var(--sf-muted)]">{notice}</p>}
              <Heading ctx={ctx} as="h1" className="pt-5 pb-5 text-[3.4rem] md:text-8xl leading-[0.95] text-balance break-words">
                {firstLine}{otherLines.length > 0 && <span className="block italic whitespace-pre-line">{otherLines.join('\n')}</span>}
              </Heading>
            </div>
            <div>
              {image && <Image src={image} alt="" priority className={`w-full aspect-[5/4] md:aspect-[4/5] ${cover}`} />}
              {photoHint}
              <div className="mt-3 flex items-start justify-between gap-6">
                {sub && <p className="text-sm text-[var(--sf-muted)] max-w-[30ch]">{sub}</p>}
                {button && <button type="button" onClick={toCatalog} className="flex-shrink-0 min-h-[40px] inline-flex items-center gap-2 text-sm font-semibold border-b border-[var(--sf-text)]">{button} <ArrowRight size={14} /></button>}
              </div>
            </div>
          </section>
        )}
        {bold && (
          <section {...heroId} className="px-4 pt-4">
            <Heading ctx={ctx} as="h1" className="text-[clamp(2.75rem,15vw,8rem)] leading-[0.9] whitespace-pre-line break-words">{headline}</Heading>
            {notice && <p {...noticeId} className="b-box inline-block mt-4 -rotate-2 bg-[var(--sf-accent)] text-[var(--sf-accent-ink)] px-3 py-1.5 text-xs font-bold">{notice}</p>}
            {sub && <p className="mt-4 text-[15px] max-w-[42ch]">{sub}</p>}
            <div className="mt-4 space-y-3">{search}{chips}</div>
            {image && <div className="b-box mt-3"><Image src={image} alt="" priority className={`w-full aspect-[3/2] md:aspect-[21/9] ${cover}`} /></div>}
            {photoHint}
          </section>
        )}
        {t.family === 'atelier' && (
          <section {...heroId} className="relative">
            {image && (
              <div className="relative md:px-4">
                <Image src={image} alt="" priority className={`w-full h-[68dvh] min-h-[460px] max-h-[760px] ${cover} [&>img]:object-top`} />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0D0B0A] via-black/25 to-black/30" />
              </div>
            )}
            <div className={image ? 'absolute inset-x-0 bottom-0 px-4 md:px-10 pb-4' : 'px-4 pt-16'}>
              {notice && <p {...noticeId} className="text-xs text-[var(--sf-accent)]">{notice}</p>}
              <Heading ctx={ctx} as="h1" className="mt-2 text-[2.9rem] md:text-7xl leading-[0.98] max-w-[14ch] text-balance whitespace-pre-line break-words">{headline}</Heading>
              {sub && <p className="mt-3 text-sm text-white/85 max-w-[38ch]">{sub}</p>}
              <div className="mt-5 flex items-center gap-5">
                {button && <button type="button" onClick={toCatalog} className="h-11 px-5 text-sm font-semibold bg-[var(--sf-accent)] text-[var(--sf-accent-ink)]">{button}</button>}
                {wa && <a href={preview ? undefined : wa} target="_blank" rel="noopener noreferrer" className="h-11 inline-flex items-center gap-2 text-sm font-semibold"><WhatsappLogo size={17} /> Ask a question</a>}
              </div>
            </div>
            {photoHint}
          </section>
        )}
        {belowHero}
        {sections}
        <MiniFooter store={store} preview={preview} />
      </main>
      {menuPanel}
    </div>
  )
}
