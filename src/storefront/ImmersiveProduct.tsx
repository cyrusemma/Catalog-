/**
 * Product page for shops on a liquid glass, Editorial, Bold or After dark
 * template. Every other shop, and the marketplace, keeps the standard page.
 */
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { motion, useReducedMotion } from 'framer-motion'
import { ArrowLeft, Heart, Minus, Plus, ShareNetwork, Star, WhatsappLogo } from '@phosphor-icons/react'
import { toast } from 'sonner'
import SEOHead from '../components/layout/SEOHead'
import { useStoreContext } from '../contexts/StoreContext'
import { useCurrencyFormatter } from '../hooks/useCurrencyFormatter'
import { useCustomerSession } from '../hooks/useCustomerSession'
import { useProduct } from '../hooks/useProducts'
import { sanitizeHtml } from '../lib/sanitizeHtml'
import { supabase } from '../lib/supabase'
import { activeFlashSalePrice, effectivePrice } from '../lib/utils'
import { ProductReviewsSection } from '../pages/ProductDetail'
import { useCartStore } from '../store/cartStore'
import { useRecentStore } from '../store/recentStore'
import { useSignInStore } from '../store/signInStore'
import { useWishlistStore } from '../store/wishlistStore'
import type { Product, ProductVariant } from '../types'
import type { StoreDesign } from './design'
import { Card } from './ImmersiveStore'
import { Glow, MiniFooter, useImmersiveScope } from './immersiveShared'
import { Heading, soldOut, stripHtml, waLink, type Ctx, type StorePageStore } from './StorePage'

const TIMES = ['9:00 am', '10:30 am', '12:00 pm', '1:30 pm', '3:00 pm', '4:30 pm', '6:00 pm', '7:30 pm']

function nextDays(count: number) {
  return Array.from({ length: count }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() + i)
    return {
      key: d.toDateString(),
      day: i === 0 ? 'Today' : d.toLocaleDateString('en-GB', { weekday: 'short' }),
      date: d.getDate(),
      full: d.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }),
    }
  })
}

function OptionRow({ label, children }: { label: string; children: ReactNode }) {
  return <div role="group" aria-label={label} className="flex flex-wrap gap-2">{children}</div>
}

export default function ImmersiveProduct({ design }: { design: StoreDesign }) {
  const { id, storeSlug } = useParams<{ id: string; storeSlug: string }>()
  const navigate = useNavigate()
  const sc = useStoreContext()
  const { t, scope, css } = useImmersiveScope(design)
  const { data: product, isLoading } = useProduct(id!, false)
  const money = useCurrencyFormatter()
  const formatPrice = (n: number) => money(n).replace(/\.00$/, '')
  const reduce = useReducedMotion()
  const { session } = useCustomerSession()
  const openSignIn = useSignInStore(s => s.openModal)
  const addItem = useCartStore(s => s.addItem)
  const addRecent = useRecentStore(s => s.addRecent)
  const toggleWishlist = useWishlistStore(s => s.toggle)
  const saved = useWishlistStore(s => s.has(product?.id ?? ''))

  const [variant, setVariant] = useState<ProductVariant | null>(null)
  const [size, setSize] = useState<string | null>(null)
  const [color, setColor] = useState<string | null>(null)
  const [qty, setQty] = useState(1)
  const [slide, setSlide] = useState(0)
  const days = useMemo(() => nextDays(5), [])
  const [day, setDay] = useState(days[0])
  const [time, setTime] = useState<string | null>(null)
  const galleryRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!product) return
    addRecent(product)
    setVariant(product.variants?.[0] ?? null)
    setSize(null); setColor(null); setQty(1); setSlide(0); setTime(null)
    galleryRef.current?.scrollTo({ left: 0 })
  }, [product, addRecent])

  const { data: others } = useQuery<Product[]>({
    queryKey: ['store-products', sc.storeId],
    queryFn: async () => {
      const { data, error } = await supabase.from('products').select('*').eq('store_id', sc.storeId).eq('is_published', true).order('created_at', { ascending: false })
      if (error) throw error
      return data || []
    },
    enabled: !!sc.storeId,
  })

  const store: StorePageStore = {
    name: sc.storeName, slug: sc.storeSlug, logo_url: sc.logoUrl, hero_images: sc.heroImages, tagline: sc.tagline,
    whatsapp_number: sc.whatsappNumber, social_instagram: sc.socialInstagram, social_tiktok: sc.socialTiktok,
    social_facebook: sc.socialFacebook, operating_hours: sc.operatingHours,
  }
  const glass = t.family === 'glass'
  const bold = t.family === 'bold'
  const booking = t.products === 'services'
  const round = glass ? 14 : 0
  const back = () => navigate(`/s/${storeSlug}`)

  const shell = (children: ReactNode) => (
    <div className={`g-scope ${scope} relative min-h-dvh text-[var(--sf-text)] ${glass ? '' : 'bg-[var(--sf-bg)]'}`}>
      <style>{css}</style>
      {glass && <Glow t={t} />}
      <div className="relative z-10">{children}</div>
    </div>
  )

  if (isLoading) {
    return shell(
      <div className="max-w-6xl mx-auto px-6 pt-24 animate-pulse" aria-busy="true" aria-label="Loading product">
        <div className="aspect-square max-w-sm mx-auto rounded-[28px] bg-white/30" />
        <div className="mt-8 h-8 w-2/3 rounded-full bg-white/30" />
      </div>,
    )
  }
  if (!product || (sc.storeId && product.store_id !== sc.storeId)) {
    return shell(
      <div className="min-h-dvh flex flex-col items-center justify-center text-center px-6">
        <div className="p-8 bg-[var(--sf-bg)] rounded-3xl">
          <h1 className="text-xl font-semibold">We couldn’t find that product</h1>
          <p className="mt-2 text-sm text-[var(--sf-muted)]">It may have been removed.</p>
          <button type="button" onClick={back} className="mt-5 h-11 px-5 rounded-full text-sm font-semibold bg-[var(--sf-accent)] text-[var(--sf-accent-ink)]">Back to {store.name}</button>
        </div>
      </div>,
    )
  }

  const ctx: Ctx = { t, store, products: others || [], loading: false, preview: false, formatPrice, price: p => formatPrice(effectivePrice(p)) }
  const images = [...new Set([...(product.images || []), ...(product.variants || []).map(v => v.image_url).filter((u): u is string => !!u)])]
  const flash = activeFlashSalePrice(product)
  const price = variant ? variant.price : flash ?? product.selling_price
  const before = variant ? variant.original_price : flash != null ? product.selling_price : product.original_price
  const out = soldOut(product) || (typeof variant?.stock === 'number' && variant.stock <= 0)
  const specs = Object.entries(product.specs || {}).filter(([, v]) => v)
  const missing = product.sizes?.length && !size ? 'a size' : product.colors?.length && !color ? 'a colour' : null

  const picked = [variant?.name, size && `Size ${size}`, color].filter(Boolean).join(', ')
  const title = `${product.title}${picked ? ` (${picked})` : ''}`
  const message = booking
    ? `Hi ${store.name}, I’d like to book: ${title}, ${formatPrice(price)}.\n${time ? `Preferred time: ${day.full}, ${time}.` : `Preferred day: ${day.full}.`}\nIs that free?`
    : out
      ? `Hi ${store.name}, when will ${title} be available again?`
      : `Hi ${store.name}, I’d like to order:\n\n${qty} x ${title}\nTotal: ${formatPrice(price * qty)}\n\n${window.location.href}`
  const wa = waLink(store, message)

  const add = () => {
    if (missing) { toast.error(`Choose ${missing} first`); return }
    addItem(product, qty, { variant, size, color })
  }
  const save = () => {
    if (!session) { openSignIn('Sign in to save favorites.'); return }
    toggleWishlist(product)
  }
  const share = async () => {
    const url = window.location.href
    if (navigator.share) {
      try { await navigator.share({ title: product.title, url }) } catch { /* cancelled */ }
      return
    }
    try { await navigator.clipboard.writeText(url); toast.success('Link copied') } catch { toast.error('Couldn’t copy the link') }
  }

  const pickVariant = (v: ProductVariant) => {
    setVariant(v)
    const i = v.image_url ? images.indexOf(v.image_url) : -1
    const el = galleryRef.current
    if (i >= 0 && el) el.scrollTo({ left: i * el.clientWidth, behavior: reduce ? 'auto' : 'smooth' })
  }

  const circle = `w-11 h-11 flex items-center justify-center flex-shrink-0 ${glass ? 'g-pill g-press rounded-full' : bold ? 'b-box b-press bg-white' : ''}`
  // Glass over a pale glow needs a darker tint for its white icons to show.
  const circleStyle = glass ? ({ '--g-pill': '50 44 40', '--g-pill-a': 0.5 } as React.CSSProperties) : undefined
  const chip = (on: boolean) => `g-press min-h-[42px] px-4 text-sm font-semibold ${glass ? 'rounded-full' : ''} ${
    on ? 'bg-[var(--sf-accent)] text-[var(--sf-accent-ink)] border border-[var(--sf-accent)]' : 'bg-[var(--sf-surface)] border border-[var(--sf-border)]'}`
  const more = (others || []).filter(p => p.id !== product.id && (!product.category || p.category === product.category)).slice(0, 8)
  const inView = { initial: reduce ? false : { y: 40, opacity: 0 }, animate: { y: 0, opacity: 1 } } as const

  return shell(
    <>
      <SEOHead title={product.title} description={stripHtml(product.description).slice(0, 160) || product.title} image={images[0]} type="product" />
      <header className="max-w-6xl mx-auto px-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] flex items-center gap-2.5">
        <button type="button" onClick={back} aria-label={`Back to ${store.name}`} className={`${circle} mr-auto`} style={circleStyle}><ArrowLeft size={20} /></button>
        <button type="button" onClick={share} aria-label="Share" className={circle} style={circleStyle}><ShareNetwork size={20} /></button>
        <button type="button" onClick={save} aria-label={saved ? 'Remove from saved' : 'Save'} aria-pressed={saved} className={circle} style={circleStyle}><Heart size={20} weight={saved ? 'fill' : 'regular'} /></button>
      </header>

      <main className="max-w-6xl mx-auto md:grid md:grid-cols-2 md:gap-10 md:items-start md:px-4 md:pt-6 md:pb-10">
        {/* Photos */}
        <div className="pt-5 md:pt-0 md:sticky md:top-6">
          <motion.div
            initial={reduce ? false : { scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 220, damping: 26 }}
            className={`mx-auto overflow-hidden ${glass ? 'w-[78%] md:w-full shadow-[0_24px_60px_rgb(0_0_0/0.28)]' : bold ? 'b-box w-[calc(100%-2rem)] md:w-full' : 'w-full'}`}
            style={{ borderRadius: glass ? 32 : 0 }}
          >
            <div
              ref={galleryRef}
              onScroll={e => setSlide(Math.round(e.currentTarget.scrollLeft / Math.max(1, e.currentTarget.clientWidth)))}
              className="g-noscroll flex overflow-x-auto snap-x snap-mandatory bg-[var(--sf-surface)]"
              style={{ aspectRatio: glass || bold ? '1 / 1' : '4 / 5' }}
            >
              {images.length ? images.map((src, i) => (
                <img key={src} src={src} alt={i === 0 ? product.title : `${product.title}, photo ${i + 1}`} loading={i ? 'lazy' : 'eager'} className="w-full h-full flex-shrink-0 snap-center object-cover" />
              )) : <span className="m-auto text-sm text-[var(--sf-muted)]">No photo yet</span>}
            </div>
          </motion.div>
          {images.length > 1 && (
            <div className="flex justify-center gap-0.5 pt-2">
              {images.map((src, i) => (
                <button key={src} type="button" aria-label={`Photo ${i + 1}`} aria-current={i === slide}
                  onClick={() => galleryRef.current?.scrollTo({ left: i * galleryRef.current.clientWidth, behavior: reduce ? 'auto' : 'smooth' })}
                  className="h-8 px-1 flex items-center">
                  <span className={`block h-2 rounded-full transition-all ${i === slide ? 'w-6 opacity-100' : 'w-2 opacity-45'} bg-[var(--sf-text)]`} />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <motion.div {...inView} transition={{ type: 'spring', stiffness: 260, damping: 30 }}
          className={`${glass ? 'g-sheet mt-4 md:mt-0 rounded-t-[30px] md:rounded-[30px]' : 'mt-2 md:mt-0'} px-4 md:px-7 pt-6 pb-8`}>
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              {product.category && <p className="text-[13px] font-semibold text-[var(--g-accent-text)]">{product.category}</p>}
              <Heading ctx={ctx} as="h1" className="mt-0.5 text-3xl leading-[1.08] break-words">{product.title}</Heading>
            </div>
            <div className="text-right flex-shrink-0 pt-0.5">
              <p className="text-2xl font-bold leading-tight">{formatPrice(price)}</p>
              {!!before && before > price && <p className="text-sm text-[var(--sf-muted)]"><del>{formatPrice(before)}</del></p>}
              {!!product.rating && (
                <p className="mt-1 inline-flex items-center gap-1 text-xs text-[var(--sf-muted)]"><Star size={13} weight="fill" className="text-[#F5A623]" /> {product.rating} ({product.rating_count || 1})</p>
              )}
            </div>
          </div>
          {product.is_preorder && <p className="mt-3 text-sm font-medium">Pre-order: made or shipped after you order.</p>}

          <div className="mt-5 space-y-3">
            {!!product.variants?.length && <OptionRow label="Options">{product.variants.map(v => <button key={v.id} type="button" aria-pressed={variant?.id === v.id} onClick={() => pickVariant(v)} className={chip(variant?.id === v.id)}>{v.name}</button>)}</OptionRow>}
            {!!product.sizes?.length && <OptionRow label="Size">{product.sizes.map(x => <button key={x} type="button" aria-pressed={size === x} onClick={() => setSize(x)} className={chip(size === x)}>{x}</button>)}</OptionRow>}
            {!!product.colors?.length && <OptionRow label="Colour">{product.colors.map(x => <button key={x} type="button" aria-pressed={color === x} onClick={() => setColor(x)} className={chip(color === x)}>{x}</button>)}</OptionRow>}
          </div>

          {booking && !out && (
            <div className="mt-5">
              <p className="text-sm font-semibold mb-2">When suits you?</p>
              <div className="grid grid-cols-5 gap-2">
                {days.map(d => (
                  <button key={d.key} type="button" aria-label={d.full} aria-pressed={day.key === d.key} onClick={() => setDay(d)}
                    className={`h-14 rounded-[14px] flex flex-col items-center justify-center ${day.key === d.key ? 'bg-[var(--sf-accent)] text-[var(--sf-accent-ink)]' : 'g-card'}`}>
                    <span className="text-xs">{d.day}</span><span className="font-bold">{d.date}</span>
                  </button>
                ))}
              </div>
              <div className="mt-2 grid grid-cols-4 gap-2">
                {TIMES.map(x => (
                  <button key={x} type="button" aria-pressed={time === x} onClick={() => setTime(time === x ? null : x)}
                    className={`h-11 rounded-[14px] text-[13px] font-semibold whitespace-nowrap ${time === x ? 'bg-[var(--sf-accent)] text-[var(--sf-accent-ink)]' : 'g-card'}`}>{x}</button>
                ))}
              </div>
              <p className="mt-2 text-xs text-[var(--sf-muted)]">This is a request. {store.name} confirms the time on WhatsApp.</p>
            </div>
          )}

          {specs.length > 0 && (
            <dl className="mt-5 grid grid-cols-3 gap-2">
              {specs.slice(0, 6).map(([k, v]) => (
                <div key={k} className="min-w-0 p-3 bg-[var(--sf-surface)] border border-[var(--sf-border)]" style={{ borderRadius: round }}>
                  <dt className="text-[11px] text-[var(--sf-muted)] truncate">{k}</dt>
                  <dd className="mt-0.5 text-[13px] font-semibold leading-snug break-words">{v}</dd>
                </div>
              ))}
            </dl>
          )}

          {stripHtml(product.description) && (
            <div className="mt-5 text-[15px] leading-relaxed text-[var(--sf-muted)] [&>p]:mb-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5 [&_a]:underline break-words"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(product.description) }} />
          )}
          {!!product.key_features?.length && (
            <ul className="mt-4 space-y-1.5 text-[15px] list-disc pl-5">{product.key_features.map((f, i) => <li key={i}>{f}</li>)}</ul>
          )}

          {/* Order */}
          <div className="mt-6 space-y-2.5">
            <div className="flex gap-2.5">
              {!booking && !out && (
                <div className={`h-[54px] px-1 flex items-center bg-[var(--sf-surface)] border border-[var(--sf-border)] ${glass ? 'rounded-full' : ''}`}>
                  <button type="button" aria-label="One less" disabled={qty <= 1} onClick={() => setQty(n => Math.max(1, n - 1))} className="w-10 h-11 flex items-center justify-center disabled:opacity-35"><Minus size={16} weight="bold" /></button>
                  <span className="w-6 text-center font-bold" aria-live="polite">{qty}</span>
                  <button type="button" aria-label="One more" onClick={() => setQty(n => n + 1)} className="w-10 h-11 flex items-center justify-center"><Plus size={16} weight="bold" /></button>
                </div>
              )}
              {wa && (
                <a href={wa} target="_blank" rel="noopener noreferrer"
                  onClick={e => { if (missing && !out) { e.preventDefault(); toast.error(`Choose ${missing} first`) } }}
                  className={`g-press flex-1 min-w-0 h-[54px] px-3 inline-flex items-center justify-center gap-2 text-[15px] font-semibold ${bold ? 'b-box b-press bg-[var(--sf-accent)] text-[var(--sf-accent-ink)]' : `g-wa ${glass ? 'rounded-full' : ''}`}`}>
                  <WhatsappLogo size={20} className="flex-shrink-0" />
                  <span className="truncate">{out ? 'Ask when it’s back' : booking ? (time ? `Book ${day.day}, ${time}` : `Book ${day.day}`) : 'Order on WhatsApp'}</span>
                </a>
              )}
            </div>
            {out && <p className="text-sm font-medium">Sold out right now.</p>}
            {!booking && !out && (
              <button type="button" onClick={add} className={`g-press w-full h-12 text-[15px] font-semibold border border-[var(--sf-text)] ${glass ? 'rounded-full' : ''}`}>Add to cart</button>
            )}
          </div>
        </motion.div>
      </main>

      <div className={glass ? 'bg-[var(--sf-bg)]' : ''}>
        <div className="max-w-6xl mx-auto pb-8">
          {more.length > 0 && !booking && (
            <section className="pt-8">
              <Heading ctx={ctx} className="px-4 text-2xl mb-3">You may also like</Heading>
              <div className="g-noscroll flex gap-3 overflow-x-auto snap-x px-4 scroll-px-4 pb-2">
                {more.map(p => <div key={p.id} className="snap-start flex-shrink-0 w-[44%] sm:w-[30%] lg:w-[22%]"><Card ctx={ctx} product={p} /></div>)}
              </div>
            </section>
          )}
          <div className="mt-10 mx-4 p-4 sm:p-6 rounded-3xl bg-cream-50 dark:bg-dark-900 text-dark-800 dark:text-white">
            <ProductReviewsSection productId={product.id} storeId={product.store_id ?? null} />
          </div>
          <MiniFooter store={store} />
        </div>
      </div>
    </>,
  )
}
