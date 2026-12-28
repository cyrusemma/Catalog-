/**
 * Renders a merchant's shop from its design (template + sections).
 * Used by the live storefront (/s/:slug) and by the live preview in the
 * merchant's "Design your shop" editor (preview = true makes links inert).
 */
import { useEffect, useId, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import { sizedImage } from '../lib/imageSize'
import { Link } from 'react-router-dom'
import { MagnifyingGlass, WhatsappLogo, InstagramLogo, TiktokLogo, FacebookLogo, Clock, Truck, Receipt, MapPin, Plus, Minus, CalendarCheck } from '@phosphor-icons/react'
import Image from '../components/ui/Image'
import { useCurrencyFormatter } from '../hooks/useCurrencyFormatter'
import { effectivePrice, toWhatsAppNumber } from '../lib/utils'
import type { Product } from '../types'
import { ensureTemplateFonts, templateFor, inkOn, paletteFor, resolveFonts, sectionImage, type Section, type StoreDesign, type Template } from './design'

export interface StorePageStore {
  name: string
  slug: string
  logo_url: string | null
  hero_images: string[]
  tagline: string | null
  whatsapp_number: string | null
  social_instagram: string | null
  social_tiktok: string | null
  social_facebook: string | null
  operating_hours: string | null
  delivery_fee?: number | null
  minimum_order_amount?: number | null
}

export interface StorePageProps {
  design: StoreDesign
  store: StorePageStore
  products: Product[] | undefined
  loading?: boolean
  /** Editor preview: links don't navigate, empty sections show a hint. */
  preview?: boolean
  /** Preview only: pin light or dark instead of following the site. */
  forceMode?: 'light' | 'dark'
  /** Shown just under the welcome banner (follow button, owner tools). */
  belowHero?: ReactNode
}

export const stripHtml = (html: string) => (html || '').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim()

function socialHref(value: string, base: string) {
  const v = value.trim()
  return /^https?:\/\//i.test(v) ? v : base + v.replace(/^@/, '')
}

// ─── Shared context passed to every section ─────────────────────────────────

export interface Ctx {
  t: Template
  store: StorePageStore
  products: Product[]
  loading: boolean
  preview: boolean
  price: (p: Product) => string
  formatPrice: (n: number) => string
}

export function Heading({ ctx, as: Tag = 'h2', className = '', children }: { ctx: Ctx; as?: 'h1' | 'h2' | 'h3'; className?: string; children: ReactNode }) {
  const hs = ctx.t.headingStyle
  return (
    <Tag
      className={className}
      style={{
        fontFamily: 'var(--sf-display)',
        textTransform: hs?.textTransform,
        letterSpacing: hs?.letterSpacing,
        fontStretch: hs?.fontStretch,
        fontWeight: hs?.fontWeight ?? (ctx.t.id === 'maison' || ctx.t.id === 'glow' || ctx.t.id === 'kitchen' ? 400 : 700),
      }}
    >
      {children}
    </Tag>
  )
}

function ProductLink({ ctx, product, className, style, children }: { ctx: Ctx; product: Product; className?: string; style?: CSSProperties; children: ReactNode }) {
  if (ctx.preview) return <div className={className} style={style}>{children}</div>
  return <Link to={`/s/${ctx.store.slug}/product/${product.id}`} className={className} style={style}>{children}</Link>
}

export const soldOut = (p: Product) => p.stock_status === 'out_of_stock'

/** wa.me link to the store with a message typed in, or undefined without a number. */
export function waLink(store: StorePageStore, message: string) {
  const n = store.whatsapp_number && toWhatsAppNumber(store.whatsapp_number)
  return n ? `https://wa.me/${n}?text=${encodeURIComponent(message)}` : undefined
}

export function Hint({ children }: { children: ReactNode }) {
  return (
    <div className="mx-4 my-6 rounded-[var(--sf-radius)] border border-dashed border-[var(--sf-border)] p-5 text-center text-sm text-[var(--sf-muted)]">
      {children}
    </div>
  )
}

// ownerDocument: in the editor the page lives inside a preview iframe
const scrollToCatalog = (e: React.MouseEvent<HTMLElement>) =>
  e.currentTarget.ownerDocument.getElementById('sf-catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' })

function AccentButton({ children, onClick, href, outline = false }: { children: ReactNode; onClick?: (e: React.MouseEvent<HTMLElement>) => void; href?: string; outline?: boolean }) {
  const cls = `inline-flex items-center justify-center gap-2 px-6 h-12 text-sm font-semibold transition-opacity hover:opacity-90 ${
    outline ? 'border border-current' : 'bg-[var(--sf-accent)] text-[var(--sf-accent-ink)]'
  }`
  const style = { borderRadius: 'min(var(--sf-radius), 999px)' }
  if (href) return <a href={href} target="_blank" rel="noopener noreferrer" className={cls} style={style}>{children}</a>
  return <button type="button" onClick={onClick} className={cls} style={style}>{children}</button>
}

// ─── Sections ───────────────────────────────────────────────────────────────

// No hero photo yet: a solid banner in the shop's own colour with its logo
// (or first letter), name and tagline, so a new shop never opens on an empty frame.
function ColourBanner({ ctx, headline, sub, button }: { ctx: Ctx; headline: string; sub: string; button?: string }) {
  const { store } = ctx
  return (
    <section className="px-4 pt-4 max-w-6xl mx-auto">
      <div
        className="relative overflow-hidden bg-[var(--sf-accent)] text-[var(--sf-accent-ink)] px-6 py-9 sm:px-12 sm:py-14 flex flex-col items-center text-center"
        style={{ borderRadius: 'var(--sf-radius)' }}
      >
        <div aria-hidden="true" className="absolute -right-16 -top-16 w-56 h-56 rounded-full bg-white/10" />
        <div aria-hidden="true" className="absolute -left-10 -bottom-20 w-48 h-48 rounded-full bg-black/5" />
        {store.logo_url ? (
          <img src={store.logo_url} alt="" className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full object-cover ring-4 ring-white/40 mb-4" />
        ) : (
          <span className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-white/20 ring-4 ring-white/30 mb-4 flex items-center justify-center text-3xl font-bold">
            {store.name.charAt(0).toUpperCase()}
          </span>
        )}
        <Heading ctx={ctx} as="h1" className="relative text-4xl sm:text-6xl leading-[0.98] max-w-2xl whitespace-pre-line">{headline}</Heading>
        {sub && <p className="relative mt-3 text-base sm:text-lg opacity-90 max-w-md">{sub}</p>}
        {button && (
          <button
            type="button"
            onClick={scrollToCatalog}
            className="relative mt-6 inline-flex items-center justify-center px-6 h-12 text-sm font-semibold bg-[var(--sf-accent-ink)] text-[var(--sf-accent)] hover:opacity-90 transition-opacity"
            style={{ borderRadius: 'min(var(--sf-radius), 999px)' }}
          >
            {button}
          </button>
        )}
      </div>
    </section>
  )
}

function Hero({ ctx, section }: { ctx: Ctx; section: Section }) {
  const { t, store } = ctx
  const img = sectionImage(section.props.image, store.hero_images?.[0])
  const headline = section.props.headline || store.name
  const sub = section.props.subtext ?? store.tagline ?? ''
  const button = section.props.buttonLabel
  const logo = store.logo_url ? (
    <img src={store.logo_url} alt="" className="w-12 h-12 object-cover flex-shrink-0" style={{ borderRadius: Math.min(t.radius, 14) }} />
  ) : null

  // Photo-led layouts fall back to the colour banner when there is no photo.
  if (!img && (t.hero === 'photo-card' || t.hero === 'cinematic' || t.hero === 'arch')) {
    return <ColourBanner ctx={ctx} headline={headline} sub={sub} button={button} />
  }

  if (t.hero === 'photo-card') {
    return (
      <section className="px-4 pt-4">
        <div className="relative overflow-hidden max-w-6xl mx-auto" style={{ borderRadius: 'var(--sf-radius)' }}>
          {img ? (
            <Image src={img} alt="" priority className="w-full aspect-[4/5] sm:aspect-[16/7] object-cover" />
          ) : (
            <div className="w-full aspect-[4/3] sm:aspect-[16/6] bg-[var(--sf-accent)]" />
          )}
          <div className={`absolute inset-0 ${img ? 'bg-gradient-to-t from-black/70 via-black/10 to-transparent' : ''}`} />
          <div className={`absolute inset-x-0 bottom-0 p-6 sm:p-10 ${img ? 'text-white' : 'text-[var(--sf-accent-ink)]'}`}>
            {(logo || headline !== store.name) && (
              <div className="flex items-center gap-3 mb-4">{logo}{headline !== store.name && <span className="text-sm font-semibold opacity-90">{store.name}</span>}</div>
            )}
            <Heading ctx={ctx} as="h1" className="text-4xl sm:text-6xl leading-[0.95] max-w-xl whitespace-pre-line">{headline}</Heading>
            {sub && <p className="mt-3 text-base sm:text-lg opacity-90 max-w-md">{sub}</p>}
            {button && <div className="mt-6"><AccentButton onClick={scrollToCatalog}>{button}</AccentButton></div>}
          </div>
        </div>
      </section>
    )
  }

  if (t.hero === 'menu-board') {
    return (
      <section className="px-4 pt-10 text-center">
        <div className="max-w-3xl mx-auto">
          {store.logo_url && <img src={store.logo_url} alt="" className="w-16 h-16 rounded-full object-cover mx-auto mb-5" />}
          <Heading ctx={ctx} as="h1" className="text-5xl sm:text-7xl leading-none">{headline}</Heading>
          {sub && <p className="mt-4 text-lg text-[var(--sf-muted)]">{sub}</p>}
          {store.operating_hours && (
            <p className="mt-3 inline-flex items-center gap-1.5 text-sm text-[var(--sf-muted)]"><Clock size={15} /> {store.operating_hours}</p>
          )}
          {button && <div className="mt-6"><AccentButton onClick={scrollToCatalog}>{button}</AccentButton></div>}
        </div>
        {img && (
          <div className="max-w-5xl mx-auto mt-10 overflow-hidden" style={{ borderRadius: 'var(--sf-radius)' }}>
            <Image src={img} alt="" priority className="w-full aspect-[16/9] sm:aspect-[21/9] object-cover" />
          </div>
        )}
      </section>
    )
  }

  if (t.hero === 'cinematic') {
    return (
      <section className="relative">
        {img ? (
          <Image src={img} alt="" priority className="w-full h-[72vh] min-h-[420px] max-h-[760px] object-cover" />
        ) : (
          <div className="w-full h-[56vh] min-h-[360px] max-h-[600px] bg-[var(--sf-surface)]" />
        )}
        <div className={`absolute inset-0 ${img ? 'bg-gradient-to-b from-black/20 via-black/30 to-black/70' : ''}`} />
        <div className={`absolute inset-0 flex flex-col items-center justify-end text-center px-6 pb-14 ${img ? 'text-white' : 'text-[var(--sf-text)]'}`}>
          <p className="text-xs tracking-[0.3em] opacity-80 mb-4">{store.name}</p>
          <Heading ctx={ctx} as="h1" className="text-5xl sm:text-7xl leading-[0.95] max-w-3xl">{headline}</Heading>
          {sub && <p className="mt-4 text-base sm:text-lg opacity-85 max-w-lg font-light">{sub}</p>}
          {button && <div className="mt-8"><AccentButton outline onClick={scrollToCatalog}>{button}</AccentButton></div>}
        </div>
      </section>
    )
  }

  if (t.hero === 'statement') {
    return (
      <section className="pt-8">
        <div className="px-4 max-w-6xl mx-auto">
          <Heading ctx={ctx} as="h1" className="text-[clamp(2.75rem,12vw,8rem)] leading-[0.88] break-words">{headline}</Heading>
          {sub && <p className="mt-4 text-base text-[var(--sf-muted)] max-w-md">{sub}</p>}
        </div>
        {img && <Image src={img} alt="" priority className="mt-8 w-full aspect-[4/5] sm:aspect-[21/9] object-cover" />}
        {button && <div className="px-4 max-w-6xl mx-auto mt-6"><AccentButton onClick={scrollToCatalog}>{button}</AccentButton></div>}
      </section>
    )
  }

  if (t.hero === 'arch') {
    return (
      <section className="px-4 pt-10 max-w-6xl mx-auto grid md:grid-cols-2 gap-10 items-center">
        <div>
          {logo && <div className="mb-6">{logo}</div>}
          <Heading ctx={ctx} as="h1" className="text-5xl sm:text-7xl leading-[0.95]">{headline}</Heading>
          {sub && <p className="mt-4 text-lg text-[var(--sf-muted)] max-w-md">{sub}</p>}
          {button && <div className="mt-7"><AccentButton onClick={scrollToCatalog}>{button}</AccentButton></div>}
        </div>
        {img ? (
          <div className="overflow-hidden mx-auto w-full max-w-sm" style={{ borderRadius: '999px 999px var(--sf-radius) var(--sf-radius)' }}>
            <Image src={img} alt="" priority className="w-full aspect-[3/4] object-cover" />
          </div>
        ) : (
          <div className="mx-auto w-full max-w-sm aspect-[3/4] bg-[var(--sf-accent)] opacity-20" style={{ borderRadius: '999px 999px var(--sf-radius) var(--sf-radius)' }} />
        )}
      </section>
    )
  }

  if (t.hero === 'booking') {
    const book = waLink(store, `Hi ${store.name}, I’d like to book an appointment.`)
    return (
      <section className="px-4 pt-8 max-w-6xl mx-auto">
        <div className={`grid gap-6 items-stretch ${img ? 'md:grid-cols-[1.1fr_1fr]' : ''}`}>
          <div className="flex flex-col justify-center py-4">
            {logo && <div className="mb-5">{logo}</div>}
            <Heading ctx={ctx} as="h1" className="text-[2.75rem] sm:text-6xl leading-[1.02] max-w-xl">{headline}</Heading>
            {sub && <p className="mt-4 text-lg text-[var(--sf-muted)] max-w-md">{sub}</p>}
            <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
              {button && (book && !ctx.preview
                ? <AccentButton href={book}><WhatsappLogo size={18} weight="fill" /> {button}</AccentButton>
                : <AccentButton onClick={scrollToCatalog}><CalendarCheck size={18} /> {button}</AccentButton>)}
              {store.operating_hours && (
                <span className="inline-flex items-center gap-1.5 text-sm text-[var(--sf-muted)]"><Clock size={15} /> {store.operating_hours}</span>
              )}
            </div>
          </div>
          {img && (
            <div className="overflow-hidden" style={{ borderRadius: 'var(--sf-radius)' }}>
              <Image src={img} alt="" priority className="w-full h-full min-h-[260px] max-h-[520px] aspect-[4/3] md:aspect-auto object-cover" />
            </div>
          )}
        </div>
      </section>
    )
  }

  // banner
  return (
    <section className="px-4 pt-4 max-w-6xl mx-auto">
      {img && (
        <div className="overflow-hidden" style={{ borderRadius: 'var(--sf-radius)' }}>
          <Image src={img} alt="" priority className="w-full h-36 sm:h-56 object-cover" />
        </div>
      )}
      <div className="flex items-center gap-4 mt-5">
        {logo}
        <div className="min-w-0">
          <Heading ctx={ctx} as="h1" className="text-2xl sm:text-3xl leading-tight">{headline}</Heading>
          {sub && <p className="text-sm text-[var(--sf-muted)] mt-0.5">{sub}</p>}
        </div>
      </div>
    </section>
  )
}

function Notice({ section }: { section: Section }) {
  if (!section.props.text) return null
  return (
    <div className="mt-6 bg-[var(--sf-accent)] text-[var(--sf-accent-ink)] text-center text-sm font-medium px-4 py-3">
      {section.props.text}
    </div>
  )
}

function ProductTile({ ctx, product }: { ctx: Ctx; product: Product }) {
  const { t } = ctx
  const image = product.images?.[0]
  const badge = soldOut(product) && (
    <span className="absolute top-2 left-2 text-[11px] font-semibold px-2 py-1 bg-[var(--sf-text)] text-[var(--sf-bg)]" style={{ borderRadius: Math.min(t.radius, 8) }}>Sold out</span>
  )
  const img = (
    <div className="relative overflow-hidden bg-[var(--sf-surface)]" style={{ aspectRatio: t.imageRatio, borderRadius: t.products === 'lookbook' ? 0 : 'var(--sf-radius)' }}>
      {image ? <Image src={image} sizes="(min-width: 1024px) 25vw, 50vw" alt={product.title} className={`w-full h-full object-cover ${soldOut(product) ? 'opacity-60' : ''}`} /> : null}
      {badge}
    </div>
  )

  if (t.products === 'editorial') {
    return (
      <ProductLink ctx={ctx} product={product} className="block text-center group">
        {img}
        <Heading ctx={ctx} as="h3" className="mt-4 text-2xl leading-tight">{product.title}</Heading>
        <p className="mt-1 text-sm text-[var(--sf-muted)]">{ctx.price(product)}</p>
      </ProductLink>
    )
  }
  if (t.products === 'lookbook') {
    return (
      <ProductLink ctx={ctx} product={product} className="block">
        {img}
        <div className="px-1 pt-2.5 flex items-start justify-between gap-2 text-sm">
          <span className="line-clamp-2">{product.title}</span>
          <span className="font-semibold whitespace-nowrap">{ctx.price(product)}</span>
        </div>
      </ProductLink>
    )
  }
  if (t.products === 'grid') {
    return (
      <ProductLink ctx={ctx} product={product} className="block bg-[var(--sf-surface)] border border-[var(--sf-border)] overflow-hidden" style={{ borderRadius: 'var(--sf-radius)' }}>
        <div className="relative bg-[var(--sf-bg)]" style={{ aspectRatio: '1 / 1' }}>
          {image && <Image src={image} sizes="(min-width: 1024px) 25vw, 50vw" alt={product.title} className={`w-full h-full object-cover ${soldOut(product) ? 'opacity-60' : ''}`} />}
          {badge}
        </div>
        <div className="p-3">
          <p className="text-sm leading-snug line-clamp-2 min-h-[2.5em]">{product.title}</p>
          <p className="mt-1.5 font-bold">{ctx.price(product)}</p>
        </div>
      </ProductLink>
    )
  }
  // cards
  return (
    <ProductLink ctx={ctx} product={product} className="block bg-[var(--sf-surface)] p-2 pb-4" style={{ borderRadius: 'var(--sf-radius)' }}>
      {img}
      <div className="px-2 pt-3">
        <p className="font-semibold leading-snug line-clamp-2">{product.title}</p>
        <div className="mt-2 flex items-center justify-between gap-2">
          <span className="font-bold">{ctx.price(product)}</span>
          {!soldOut(product) && (
            <span aria-hidden="true" className="w-8 h-8 rounded-full bg-[var(--sf-accent)] text-[var(--sf-accent-ink)] flex items-center justify-center"><Plus size={16} weight="bold" /></span>
          )}
        </div>
      </div>
    </ProductLink>
  )
}

function MenuList({ ctx, products }: { ctx: Ctx; products: Product[] }) {
  const groups = useMemo(() => {
    const map = new Map<string, Product[]>()
    products.forEach(p => {
      const k = p.category || 'More'
      map.set(k, [...(map.get(k) || []), p])
    })
    return [...map.entries()]
  }, [products])

  return (
    <div className="space-y-10">
      {groups.map(([cat, items]) => (
        <div key={cat}>
          <Heading ctx={ctx} as="h3" className="text-3xl mb-4">{cat}</Heading>
          <ul className="divide-y divide-[var(--sf-border)]">
            {items.map(p => (
              <li key={p.id}>
                <ProductLink ctx={ctx} product={p} className={`flex gap-4 py-4 ${soldOut(p) ? 'opacity-55' : ''}`}>
                  {p.images?.[0] && (
                    <img src={sizedImage(p.images[0], 200)} alt="" loading="lazy" className="w-16 h-16 object-cover flex-shrink-0" style={{ borderRadius: 'var(--sf-radius)' }} />
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline gap-2">
                      <span className="font-semibold">{p.title}</span>
                      <span aria-hidden="true" className="hidden sm:block flex-1 border-b border-dotted border-[var(--sf-border)] translate-y-[-4px] min-w-[1rem]" />
                      <span className="ml-auto pl-3 font-semibold whitespace-nowrap">{ctx.price(p)}</span>
                    </div>
                    {stripHtml(p.description) && <p className="mt-1 text-sm text-[var(--sf-muted)] line-clamp-2">{stripHtml(p.description)}</p>}
                    {soldOut(p) && <p className="mt-1 text-xs font-semibold text-[var(--sf-accent)]">Sold out today</p>}
                  </div>
                </ProductLink>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  )
}

/** Price list for service businesses: each row books that service on WhatsApp. */
function ServiceList({ ctx, products }: { ctx: Ctx; products: Product[] }) {
  return (
    <ul className="grid lg:grid-cols-2 gap-3">
      {products.map(p => {
        const unavailable = soldOut(p)
        const book = waLink(ctx.store, `Hi ${ctx.store.name}, I’d like to book: ${p.title} (${ctx.price(p)}). When are you free?`)
        const desc = stripHtml(p.description)
        return (
          <li key={p.id} className="flex gap-4 p-4 bg-[var(--sf-surface)] border border-[var(--sf-border)]" style={{ borderRadius: 'var(--sf-radius)' }}>
            {p.images?.[0] && (
              <ProductLink ctx={ctx} product={p} className="flex-shrink-0">
                <img src={sizedImage(p.images[0], 200)} alt="" loading="lazy" className="w-20 h-20 object-cover" style={{ borderRadius: 'calc(var(--sf-radius) * 0.6)' }} />
              </ProductLink>
            )}
            <div className="min-w-0 flex-1 flex flex-col">
              <ProductLink ctx={ctx} product={p} className="block">
                <Heading ctx={ctx} as="h3" className="text-lg leading-snug">{p.title}</Heading>
              </ProductLink>
              {desc && <p className="mt-1 text-sm text-[var(--sf-muted)] line-clamp-2">{desc}</p>}
              <div className="mt-auto pt-3 flex items-center justify-between gap-3">
                <span className="font-semibold">{ctx.price(p)}</span>
                {unavailable ? (
                  <span className="text-sm text-[var(--sf-muted)]">Not available right now</span>
                ) : book && !ctx.preview ? (
                  <a href={book} target="_blank" rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 h-10 px-4 text-sm font-semibold bg-[var(--sf-accent)] text-[var(--sf-accent-ink)] hover:opacity-90"
                    style={{ borderRadius: 'min(var(--sf-radius), 999px)' }}>
                    <WhatsappLogo size={16} weight="fill" /> Book
                  </a>
                ) : (
                  <span className="inline-flex items-center gap-1.5 h-10 px-4 text-sm font-semibold bg-[var(--sf-accent)] text-[var(--sf-accent-ink)]"
                    style={{ borderRadius: 'min(var(--sf-radius), 999px)' }}>
                    <WhatsappLogo size={16} weight="fill" /> Book
                  </span>
                )}
              </div>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

function ProductCollection({ ctx, products }: { ctx: Ctx; products: Product[] }) {
  const { t } = ctx
  if (t.products === 'menu') return <MenuList ctx={ctx} products={products} />
  if (t.products === 'services') return <ServiceList ctx={ctx} products={products} />
  const cols =
    t.products === 'editorial' ? 'grid-cols-2 lg:grid-cols-3 gap-x-6 gap-y-12'
    : t.products === 'lookbook' ? 'grid-cols-2 lg:grid-cols-4 gap-x-1 gap-y-8'
    : t.products === 'grid' ? 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3'
    : 'grid-cols-2 lg:grid-cols-4 gap-3'
  return (
    <div className={`grid ${cols}`}>
      {products.map(p => <ProductTile key={p.id} ctx={ctx} product={p} />)}
    </div>
  )
}

function Featured({ ctx, section }: { ctx: Ctx; section: Section }) {
  const items = ctx.products.filter(p => p.is_featured)
  if (!items.length) {
    return ctx.preview ? <Hint>Featured products appear here. Mark products as featured when you edit them.</Hint> : null
  }
  const pad = ctx.t.products === 'lookbook' ? 'px-0' : 'px-4'
  return (
    <section className="pt-14 max-w-6xl mx-auto">
      <Heading ctx={ctx} className={`text-3xl sm:text-4xl mb-6 px-4 ${ctx.t.products === 'editorial' ? 'text-center' : ''}`}>{section.props.title}</Heading>
      <div className={`flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 ${pad} [scrollbar-width:none]`}>
        {items.map(p => (
          <div key={p.id} className="snap-start shrink-0 w-[62%] sm:w-[30%] lg:w-[23%]">
            <ProductTile ctx={ctx} product={p} />
          </div>
        ))}
      </div>
    </section>
  )
}

function Catalog({ ctx, section }: { ctx: Ctx; section: Section }) {
  const [q, setQ] = useState('')
  const [cat, setCat] = useState('All')
  const [sort, setSort] = useState('newest')
  const categories = useMemo(() => ['All', ...new Set(ctx.products.map(p => p.category).filter(Boolean))], [ctx.products])

  const list = useMemo(() => {
    const needle = q.trim().toLowerCase()
    const out = ctx.products.filter(p =>
      (cat === 'All' || p.category === cat) &&
      (!needle || p.title.toLowerCase().includes(needle) || (p.category || '').toLowerCase().includes(needle)))
    if (sort === 'price_asc') out.sort((a, b) => effectivePrice(a) - effectivePrice(b))
    if (sort === 'price_desc') out.sort((a, b) => effectivePrice(b) - effectivePrice(a))
    return out
  }, [ctx.products, q, cat, sort])

  const pill = (active: boolean) =>
    `shrink-0 px-4 h-9 text-sm font-medium border transition-colors ${active ? 'bg-[var(--sf-text)] text-[var(--sf-bg)] border-[var(--sf-text)]' : 'border-[var(--sf-border)] hover:border-[var(--sf-muted)]'}`

  return (
    <section id="sf-catalog" className="pt-14 max-w-6xl mx-auto scroll-mt-24">
      <div className="px-4">
        <Heading ctx={ctx} className={`text-3xl sm:text-4xl mb-5 ${ctx.t.products === 'editorial' ? 'text-center' : ''}`}>{section.props.title || 'Products'}</Heading>
        {(section.props.showSearch || ctx.t.products === 'grid') && (
          <div className="flex gap-2 mb-4">
            <label className="relative flex-1">
              <span className="sr-only">Search products</span>
              <MagnifyingGlass size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--sf-muted)]" />
              <input
                value={q}
                onChange={e => setQ(e.target.value)}
                placeholder={`Search ${ctx.store.name}`}
                className="w-full h-11 pl-10 pr-3 bg-[var(--sf-surface)] border border-[var(--sf-border)] text-sm outline-none focus:border-[var(--sf-accent)] placeholder:text-[var(--sf-muted)]"
                style={{ borderRadius: 'min(var(--sf-radius), 14px)' }}
              />
            </label>
            {ctx.t.products === 'grid' && (
              <select
                value={sort}
                onChange={e => setSort(e.target.value)}
                aria-label="Sort products"
                className="h-11 px-3 bg-[var(--sf-surface)] border border-[var(--sf-border)] text-sm"
                style={{ borderRadius: 'min(var(--sf-radius), 14px)' }}
              >
                <option value="newest">Newest</option>
                <option value="price_asc">Price: low to high</option>
                <option value="price_desc">Price: high to low</option>
              </select>
            )}
          </div>
        )}
        {categories.length > 2 && ctx.t.products !== 'menu' && (
          <div className="flex gap-2 overflow-x-auto pb-2 mb-4 -mx-4 px-4 [scrollbar-width:none]">
            {categories.map(c => (
              <button key={c} type="button" onClick={() => setCat(c)} className={pill(cat === c)} style={{ borderRadius: 'min(var(--sf-radius), 999px)' }}>
                {c}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className={ctx.t.products === 'lookbook' ? '' : 'px-4'}>
        {ctx.loading ? (
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {Array.from({ length: 4 }).map((_, i) => <div key={i} className="aspect-square bg-[var(--sf-surface)] animate-pulse" style={{ borderRadius: 'var(--sf-radius)' }} />)}
          </div>
        ) : list.length ? (
          <ProductCollection ctx={ctx} products={list} />
        ) : ctx.products.length ? (
          <p className="py-12 text-center text-[var(--sf-muted)]">Nothing matches that. Try another word or category.</p>
        ) : (
          <p className="py-12 text-center text-[var(--sf-muted)]">{ctx.t.products === 'services'
            ? (ctx.preview ? 'Your services will appear here once you add them as products, with a price each.' : 'No services listed yet. Message us on WhatsApp to ask.')
            : (ctx.preview ? 'Your products will appear here once you add them.' : 'No products yet. Check back soon.')}</p>
        )}
      </div>
    </section>
  )
}

export function About({ ctx, section }: { ctx: Ctx; section: Section }) {
  const img = sectionImage(section.props.image, ctx.store.hero_images?.[1])
  if (!section.props.text?.trim()) return ctx.preview ? <Hint>Write a few lines about your shop here. It stays hidden until you do.</Hint> : null
  return (
    <section className={`pt-16 px-4 max-w-6xl mx-auto grid gap-8 items-center ${img ? 'md:grid-cols-2' : ''}`}>
      {img && (
        <div className="overflow-hidden" style={{ borderRadius: 'var(--sf-radius)' }}>
          <Image src={img} alt="" className="w-full aspect-[4/3] object-cover" />
        </div>
      )}
      <div className={img ? '' : 'max-w-2xl mx-auto text-center'}>
        <Heading ctx={ctx} className="text-3xl sm:text-4xl mb-4">{section.props.title}</Heading>
        <p className="text-lg leading-relaxed text-[var(--sf-muted)] whitespace-pre-line">{section.props.text}</p>
      </div>
    </section>
  )
}

export function Banner({ ctx, section }: { ctx: Ctx; section: Section }) {
  const { title, text, buttonLabel } = section.props
  const img = sectionImage(section.props.image)
  if (!img && !title && !text) return null
  return (
    <section className="pt-14 px-4 max-w-6xl mx-auto">
      <div className={`relative overflow-hidden flex items-end min-h-[300px] sm:min-h-[380px] ${img ? 'text-white' : 'bg-[var(--sf-accent)] text-[var(--sf-accent-ink)]'}`} style={{ borderRadius: 'var(--sf-radius)' }}>
        {img && <img src={sizedImage(img, 1280)} alt="" loading="lazy" className="absolute inset-0 w-full h-full object-cover" />}
        {img && <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent" />}
        <div className="relative p-6 sm:p-9 max-w-xl">
          {title && <Heading ctx={ctx} className="text-3xl sm:text-4xl leading-tight whitespace-pre-line">{title}</Heading>}
          {text && <p className="mt-2 text-[15px] opacity-95 whitespace-pre-line">{text}</p>}
          {buttonLabel && (
            <button type="button" onClick={scrollToCatalog} className="mt-5 h-11 px-5 text-sm font-semibold bg-white text-[#17181B]" style={{ borderRadius: 'min(var(--sf-radius), 999px)' }}>{buttonLabel}</button>
          )}
        </div>
      </div>
    </section>
  )
}

export function Gallery({ ctx, section }: { ctx: Ctx; section: Section }) {
  const images = (section.props.images || []).filter(Boolean)
  if (!images.length) return ctx.preview ? <Hint>Add photos to this gallery.</Hint> : null
  return (
    <section className="pt-14 px-4 max-w-6xl mx-auto">
      {section.props.title && <Heading ctx={ctx} className="text-3xl sm:text-4xl mb-5">{section.props.title}</Heading>}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
        {images.map((src, i) => (
          <img key={src + i} src={sizedImage(src, 640)} alt="" loading="lazy" className={`w-full aspect-square object-cover ${images.length % 2 && i === 0 ? 'col-span-2 sm:col-span-1 max-sm:aspect-[16/10]' : ''}`} style={{ borderRadius: 'var(--sf-radius)' }} />
        ))}
      </div>
    </section>
  )
}

export function Hours({ ctx, section }: { ctx: Ctx; section: Section }) {
  const { store } = ctx
  const rows = [
    store.operating_hours && { Icon: Clock, label: 'Opening hours', value: store.operating_hours },
    ctx.t.products !== 'services' && store.delivery_fee != null && { Icon: Truck, label: 'Delivery', value: Number(store.delivery_fee) > 0 ? `From ${ctx.formatPrice(Number(store.delivery_fee))}` : 'Free delivery' },
    ctx.t.products !== 'services' && !!store.minimum_order_amount && Number(store.minimum_order_amount) > 0 && { Icon: Receipt, label: 'Minimum order', value: ctx.formatPrice(Number(store.minimum_order_amount)) },
    section.props.location && { Icon: MapPin, label: 'Find us', value: section.props.location },
  ].filter(Boolean) as { Icon: typeof Clock; label: string; value: string }[]

  if (!rows.length) return ctx.preview ? <Hint>Add opening hours and a delivery fee in your store settings, or a location here, to fill this section.</Hint> : null
  return (
    <section className="pt-16 px-4 max-w-6xl mx-auto">
      <Heading ctx={ctx} className="text-3xl sm:text-4xl mb-6">{section.props.title}</Heading>
      <div className="grid sm:grid-cols-2 gap-3">
        {rows.map(({ Icon, label, value }) => (
          <div key={label} className="flex items-start gap-3 p-4 bg-[var(--sf-surface)] border border-[var(--sf-border)]" style={{ borderRadius: 'var(--sf-radius)' }}>
            <Icon size={20} className="text-[var(--sf-accent)] mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm text-[var(--sf-muted)]">{label}</p>
              <p className="font-semibold whitespace-pre-line">{value}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

export function Faq({ ctx, section }: { ctx: Ctx; section: Section }) {
  const items = (section.props.items || []).filter(i => i.q.trim())
  if (!items.length) return null
  return (
    <section className="pt-16 px-4 max-w-3xl mx-auto">
      <Heading ctx={ctx} className="text-3xl sm:text-4xl mb-6">{section.props.title}</Heading>
      <div className="divide-y divide-[var(--sf-border)] border-y border-[var(--sf-border)]">
        {items.map((item, i) => (
          <details key={i} className="group py-4">
            <summary className="flex items-center justify-between gap-4 cursor-pointer list-none font-semibold">
              {item.q}
              <Plus size={16} className="group-open:hidden flex-shrink-0" />
              <Minus size={16} className="hidden group-open:block flex-shrink-0" />
            </summary>
            <p className="mt-2 text-[var(--sf-muted)] whitespace-pre-line">{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  )
}

export function Contact({ ctx, section }: { ctx: Ctx; section: Section }) {
  const { store } = ctx
  const wa = waLink(store, `Hi ${store.name}, `)
  const socials = [
    store.social_instagram && { label: 'Instagram', href: socialHref(store.social_instagram, 'https://instagram.com/'), Icon: InstagramLogo },
    store.social_tiktok && { label: 'TikTok', href: socialHref(store.social_tiktok, 'https://tiktok.com/@'), Icon: TiktokLogo },
    store.social_facebook && { label: 'Facebook', href: socialHref(store.social_facebook, 'https://facebook.com/'), Icon: FacebookLogo },
  ].filter(Boolean) as { label: string; href: string; Icon: typeof InstagramLogo }[]

  return (
    <section className="pt-16 pb-6 px-4">
      <div className="max-w-3xl mx-auto text-center p-8 sm:p-12 bg-[var(--sf-surface)] border border-[var(--sf-border)]" style={{ borderRadius: 'var(--sf-radius)' }}>
        <Heading ctx={ctx} className="text-3xl sm:text-4xl">{section.props.title}</Heading>
        {section.props.text && <p className="mt-3 text-[var(--sf-muted)]">{section.props.text}</p>}
        {wa ? (
          <div className="mt-6">
            <AccentButton href={ctx.preview ? undefined : wa} onClick={ctx.preview ? () => {} : undefined}>
              <WhatsappLogo size={18} weight="fill" /> {section.props.buttonLabel || 'Chat on WhatsApp'}
            </AccentButton>
          </div>
        ) : ctx.preview ? (
          <p className="mt-5 text-sm text-[var(--sf-muted)]">Add your WhatsApp number in store settings to show the button.</p>
        ) : null}
        {socials.length > 0 && (
          <div className="mt-6 flex justify-center gap-2">
            {socials.map(({ label, href, Icon }) => (
              <a key={label} href={ctx.preview ? undefined : href} target="_blank" rel="noopener noreferrer" aria-label={label}
                className="w-11 h-11 rounded-full border border-[var(--sf-border)] flex items-center justify-center hover:border-[var(--sf-text)] transition-colors">
                <Icon size={20} />
              </a>
            ))}
          </div>
        )}
      </div>
    </section>
  )
}

// ─── Page ───────────────────────────────────────────────────────────────────

function cssVars(design: StoreDesign, mode: 'light' | 'dark') {
  const p = paletteFor(design, mode)
  const a = design.accent || p.accent
  return `--sf-bg:${p.bg};--sf-surface:${p.surface};--sf-text:${p.text};--sf-muted:${p.muted};--sf-border:${p.border};--sf-accent:${a};--sf-accent-ink:${inkOn(a)};`
}

export default function StorePage({ design, store, products, loading = false, preview = false, forceMode, belowHero }: StorePageProps) {
  const t = templateFor(design)
  const formatPrice = useCurrencyFormatter()
  const scope = `sf-${useId().replace(/[^a-zA-Z0-9]/g, '')}`

  const fonts = resolveFonts(design)
  const fontKey = fonts.google.join('|')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { ensureTemplateFonts({ fonts }) }, [fontKey])

  const ctx: Ctx = {
    t,
    store,
    products: products || [],
    loading,
    preview,
    formatPrice,
    price: p => formatPrice(effectivePrice(p)),
  }

  const base = `font-family:${fonts.body};--sf-display:${fonts.display};--sf-radius:${design.options?.radius ?? t.radius}px;`
  const light = cssVars(design, 'light')
  const dark = cssVars(design, 'dark')
  const css = forceMode
    ? `.${scope}{${base}${forceMode === 'dark' ? dark : light}}`
    : `.${scope}{${base}${light}} html.dark .${scope}{${dark}}`

  const visible = design.sections.filter(s => !s.hidden)

  return (
    <div className={`${scope} bg-[var(--sf-bg)] text-[var(--sf-text)] min-h-full pb-16`}>
      <style>{css}</style>
      {visible.map(section => {
        const node = (() => {
          switch (section.type) {
            case 'hero': return <Hero ctx={ctx} section={section} />
            case 'notice': return <Notice section={section} />
            case 'featured': return <Featured ctx={ctx} section={section} />
            case 'catalog': return <Catalog ctx={ctx} section={section} />
            case 'about': return <About ctx={ctx} section={section} />
            case 'banner': return <Banner ctx={ctx} section={section} />
            case 'gallery': return <Gallery ctx={ctx} section={section} />
            case 'hours': return <Hours ctx={ctx} section={section} />
            case 'faq': return <Faq ctx={ctx} section={section} />
            case 'contact': return <Contact ctx={ctx} section={section} />
          }
        })()
        return (
          <div key={section.id} data-section={section.type} data-section-id={section.id}>
            {node}
            {section.type === 'hero' && belowHero}
          </div>
        )
      })}
      {!visible.some(s => s.type === 'hero') && belowHero}
    </div>
  )
}
