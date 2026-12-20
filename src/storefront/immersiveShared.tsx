/** Pieces shared by the immersive shop page and product page. */
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  List, X, House, SquaresFour, Heart, User, WhatsappLogo, Handbag, CalendarBlank, Moon, Sun, ArrowUpRight, Storefront,
} from '@phosphor-icons/react'
import { useCartStore } from '../store/cartStore'
import { resolveEffectiveMode, useThemeStore } from '../store/themeStore'
import { DEFAULT_OPTIONS, ensureTemplateFonts, getTemplate, inkOn, resolveFonts, type StoreDesign, type Template } from './design'
import { waLink, type StorePageStore } from './StorePage'
import './immersive.css'

const rgb = (hex: string) => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)).join(' ')
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5]
    .map(i => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
  return 0.2126 * r + 0.7152 * g + 0.0722 * b
}
/** White on the accent while it stays readable (3:1), otherwise black or white by contrast. */
const accentInk = (hex: string) => (1.05 / (luminance(hex) + 0.05) >= 3 ? '#FFFFFF' : inkOn(hex))

function vars(t: Template, design: StoreDesign, mode: 'light' | 'dark') {
  const p = mode === 'dark' ? t.dark : t.light
  const o = design.options ?? DEFAULT_OPTIONS
  const accent = design.accent || p.accent
  const darkSheet = luminance(p.bg) < 0.2
  const tint = o.tint / 100
  const sheetAlpha = !o.glass ? 1 : darkSheet ? 0.3 + 0.7 * tint : 0.6 + 0.4 * tint
  return [
    `--sf-bg:${p.bg}`, `--sf-surface:${p.surface}`, `--sf-text:${p.text}`, `--sf-muted:${p.muted}`, `--sf-border:${p.border}`,
    `--sf-accent:${accent}`, `--sf-accent-ink:${accentInk(accent)}`,
    `--g-accent-text:${t.family === 'bold' ? p.text : `color-mix(in srgb, ${accent} ${darkSheet ? '55%, white' : '82%, black'})`}`,
    `--g-sheet:${rgb(p.bg)}`, `--g-sheet-a:${sheetAlpha.toFixed(2)}`,
    `--g-card-line:${darkSheet ? 'rgba(255,255,255,0.28)' : 'rgba(255,255,255,0.85)'}`,
    `--g-blur:${o.glass ? o.blur : 0}px`,
    `--g-pill:${o.glass ? '190 175 160' : '40 36 34'}`, `--g-pill-a:${o.glass ? 0.3 : 0.88}`,
  ].join(';') + ';'
}

/** Scoped CSS variables and fonts for a design. */
export function useImmersiveScope(design: StoreDesign, forceMode?: 'light' | 'dark') {
  const t = getTemplate(design.template)
  const fonts = resolveFonts(design)
  const fontKey = fonts.google.join('|')
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { ensureTemplateFonts({ fonts }) }, [fontKey])
  const scope = `gs-${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  const base = `font-family:${fonts.body};--sf-display:${fonts.display};--sf-radius:${t.radius}px;`
  const css = forceMode
    ? `.${scope}{${base}${vars(t, design, forceMode)}}`
    : `.${scope}{${base}${vars(t, design, 'light')}} html.dark .${scope}{${vars(t, design, 'dark')}}`
  return { t, scope, css, options: design.options ?? DEFAULT_OPTIONS }
}

interface GoProps {
  to: string
  preview?: boolean
  children: ReactNode
  className?: string
  style?: CSSProperties
  'aria-label'?: string
  onClick?: () => void
}
/** A router link that does nothing inside the editor preview. */
export function Go({ to, preview, children, ...rest }: GoProps) {
  if (preview) return <span {...rest} role="link">{children}</span>
  return <Link to={to} {...rest}>{children}</Link>
}

/** Items in the cart that belong to this shop. */
export function useCartCount(products: { id: string }[] | undefined, preview?: boolean) {
  const items = useCartStore(s => s.items)
  return useMemo(() => {
    if (preview) return 0
    const ids = new Set(products?.map(p => p.id))
    return items.filter(i => ids.has(i.product.id)).reduce((n, i) => n + i.quantity, 0)
  }, [items, products, preview])
}

/** Full-screen photo behind the page. Moves slower than the page and darkens as the sheet rises. */
export function Backdrop({ t, image, parallax, rootRef }: { t: Template; image?: string; parallax: boolean; rootRef: RefObject<HTMLElement> }) {
  const imgRef = useRef<HTMLDivElement>(null)
  const shadeRef = useRef<HTMLDivElement>(null)
  const reduce = useReducedMotion()

  useEffect(() => {
    // The page may live in the editor's preview iframe, so use its own window.
    const win = rootRef.current?.ownerDocument.defaultView
    if (!win) return
    let frame = 0
    const paint = () => {
      frame = 0
      const y = Math.max(0, win.scrollY)
      if (imgRef.current) {
        imgRef.current.style.transform = parallax && !reduce
          ? `translate3d(0, ${-Math.min(y * 0.4, win.innerHeight * 0.18)}px, 0)` : ''
      }
      if (shadeRef.current) shadeRef.current.style.opacity = String(Math.min(0.5, y / 900))
    }
    const onScroll = () => { if (!frame) frame = win.requestAnimationFrame(paint) }
    paint()
    win.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      win.removeEventListener('scroll', onScroll)
      if (frame) win.cancelAnimationFrame(frame)
    }
  }, [parallax, reduce, rootRef])

  return (
    <div aria-hidden="true" className="fixed inset-0 overflow-hidden bg-[var(--sf-bg)]">
      <div ref={imgRef} className="absolute inset-x-0 top-0 h-[120%] will-change-transform">
        <img
          src={image || t.scene}
          alt=""
          className="w-full h-full object-cover"
          // The built-in scenes are small, so they sit softly out of focus.
          style={image ? undefined : { filter: 'blur(5px)', transform: 'scale(1.05)' }}
        />
      </div>
      <div className="absolute inset-0 bg-gradient-to-b from-black/60 via-black/40 to-black/30" />
      <div ref={shadeRef} className="absolute inset-0 bg-black opacity-0" />
    </div>
  )
}

/** Soft coloured light behind a product. */
export function Glow({ t }: { t: Template }) {
  const [a, b, c] = t.glow ?? ['#888888', '#666666', '#444444']
  return (
    <div aria-hidden="true" className="fixed inset-0 overflow-hidden" style={{ background: `linear-gradient(200deg, ${a}, ${b} 55%, ${c})` }}>
      <div className="g-blob w-[70vmax] h-[60vmax] -left-[30vmax] top-[5%] opacity-70" style={{ background: a }} />
      <div className="g-blob w-[60vmax] h-[60vmax] -right-[25vmax] top-[25%] opacity-60" style={{ background: b, animationDelay: '-4s' }} />
    </div>
  )
}

export function StoreMark({ store, size = 26 }: { store: StorePageStore; size?: number }) {
  if (store.logo_url) {
    return <img src={store.logo_url} alt="" className="rounded-full object-cover flex-shrink-0" style={{ width: size, height: size }} />
  }
  return (
    <span className="rounded-full flex items-center justify-center flex-shrink-0 text-[11px] font-bold bg-[var(--sf-accent)] text-[var(--sf-accent-ink)]" style={{ width: size, height: size }}>
      {store.name.trim().charAt(0).toUpperCase()}
    </span>
  )
}

/** Side menu used by every immersive template. */
export function StoreMenu({ open, onClose, store, preview, onBrowse }: {
  open: boolean; onClose: () => void; store: StorePageStore; preview?: boolean; onBrowse: () => void
}) {
  const mode = useThemeStore(s => s.mode)
  const toggleMode = useThemeStore(s => s.toggleMode)
  const dark = resolveEffectiveMode(mode) === 'dark'
  const closeRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return
    const doc = closeRef.current?.ownerDocument
    closeRef.current?.focus()
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onCloseRef.current() }
    doc?.addEventListener('keydown', esc)
    return () => doc?.removeEventListener('keydown', esc)
  }, [open])

  const row = 'w-full flex items-center gap-3 h-12 px-3 rounded-2xl text-[15px] font-medium text-left hover:bg-[var(--sf-surface)]'
  const links = [
    { to: `/s/${store.slug}/wishlist`, label: 'Saved', Icon: Heart },
    { to: `/s/${store.slug}/cart`, label: 'Your cart', Icon: Handbag },
    { to: '/account', label: 'Account', Icon: User },
  ]
  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[70]">
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} className="absolute inset-0 bg-black/50" />
          <motion.div
            role="dialog" aria-modal="true" aria-label="Shop menu"
            initial={{ x: '-100%' }} animate={{ x: 0 }} exit={{ x: '-100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 36 }}
            className="absolute inset-y-0 left-0 w-[300px] max-w-[84vw] bg-[var(--sf-bg)] text-[var(--sf-text)] p-4 flex flex-col overflow-y-auto pt-[calc(1rem+env(safe-area-inset-top,0px))]"
          >
            <div className="flex items-center gap-3 mb-4">
              <StoreMark store={store} size={36} />
              <span className="flex-1 min-w-0 truncate font-semibold">{store.name}</span>
              <button ref={closeRef} type="button" onClick={onClose} aria-label="Close menu" className="w-11 h-11 flex items-center justify-center"><X size={20} /></button>
            </div>
            <button type="button" className={row} onClick={() => { onClose(); onBrowse() }}><SquaresFour size={20} /> Browse everything</button>
            {links.map(({ to, label, Icon }) => <Go key={to} to={to} preview={preview} className={row}><Icon size={20} /> {label}</Go>)}
            <button type="button" className={row} onClick={preview ? undefined : toggleMode}>
              {dark ? <Sun size={20} /> : <Moon size={20} />} {dark ? 'Light mode' : 'Dark mode'}
            </button>
            <div className="mt-auto pt-6">
              <Go to="/" preview={preview} className={`${row} text-[var(--sf-muted)]`}>
                <Storefront size={20} /> Other shops on Catalog <ArrowUpRight size={14} className="ml-auto" />
              </Go>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}

function CartBadge({ count }: { count: number }) {
  if (!count) return null
  return (
    <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] px-1 rounded-full text-[10px] font-bold flex items-center justify-center bg-[var(--sf-accent)] text-[var(--sf-accent-ink)]">
      {count > 9 ? '9+' : count}
    </span>
  )
}

interface HeaderProps { store: StorePageStore; preview?: boolean; count: number; onMenu: () => void }

/** Header of the liquid glass templates: menu, shop name, cart. */
export function GlassHeader({ store, preview, count, onMenu }: HeaderProps) {
  const round = 'g-pill g-press relative w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0'
  return (
    <header className="relative z-20 max-w-6xl mx-auto px-4 pt-[calc(1rem+env(safe-area-inset-top,0px))] flex items-center justify-between gap-3">
      <button type="button" onClick={onMenu} aria-label="Open menu" className={round}><List size={20} /></button>
      <div className="g-pill h-11 pl-2 pr-4 rounded-full flex items-center gap-2.5 min-w-0">
        <StoreMark store={store} />
        <span className="truncate text-[15px] font-semibold" style={{ fontFamily: 'var(--sf-display)' }}>{store.name}</span>
      </div>
      <Go to={`/s/${store.slug}/cart`} preview={preview} aria-label={count ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : 'Cart'} className={round}>
        <Handbag size={20} /><CartBadge count={count} />
      </Go>
    </header>
  )
}

/** Plain header for Editorial, Bold and After dark. */
export function FlatHeader({ t, store, preview, count, onMenu, overlay }: HeaderProps & { t: Template; overlay?: boolean }) {
  const bold = t.family === 'bold'
  const btn = `relative w-11 h-11 flex-shrink-0 flex items-center justify-center ${bold ? 'b-box b-press' : ''}`
  const nameStyle = { fontFamily: 'var(--sf-display)' }
  return (
    <header className={`${overlay ? 'absolute inset-x-0 top-0 text-white' : 'relative'} z-20`}>
      <div className="max-w-6xl mx-auto px-4 pt-[calc(0.75rem+env(safe-area-inset-top,0px))] pb-2 flex items-center justify-between gap-3">
        {bold && <span className="bg-[#0f0f0f] text-white px-3 h-9 flex items-center min-w-0 uppercase text-sm" style={nameStyle}><span className="truncate">{store.name}</span></span>}
        <button type="button" onClick={onMenu} aria-label="Open menu" className={`${btn} ${bold ? 'ml-auto bg-white' : '-ml-2'}`}><List size={21} /></button>
        {!bold && <span className={`truncate uppercase text-lg ${t.family === 'editorial' ? 'tracking-[0.12em]' : 'tracking-[0.04em]'}`} style={nameStyle}>{store.name}</span>}
        <Go to={`/s/${store.slug}/cart`} preview={preview} aria-label={count ? `Cart, ${count} ${count === 1 ? "item" : "items"}` : 'Cart'} className={`${btn} ${bold ? 'bg-[#FF6B9D]' : '-mr-2'}`}>
          <Handbag size={21} /><CartBadge count={count} />
        </Go>
      </div>
      {t.family === 'editorial' && <div className="max-w-6xl mx-auto px-4"><div className="border-b border-[var(--sf-text)]" /></div>}
    </header>
  )
}

const WIDE = 2.1 // the open tab is this many times wider than the others

/** Floating tab bar whose coloured pill springs to the tapped tab, plus the WhatsApp button. */
export function GlassTabBar({ store, preview, spring, booking, onHome, onBrowse }: {
  store: StorePageStore; preview?: boolean; spring: boolean; booking?: boolean; onHome: () => void; onBrowse: () => void
}) {
  const reduce = useReducedMotion()
  const [active, setActive] = useState(0)
  const tabs = [
    { label: 'Home', Icon: House, run: onHome },
    { label: booking ? 'Book' : 'Browse', Icon: booking ? CalendarBlank : SquaresFour, run: onBrowse },
    { label: 'Saved', Icon: Heart, to: `/s/${store.slug}/wishlist` },
    { label: 'Account', Icon: User, to: '/account' },
  ]
  const unit = 100 / (tabs.length - 1 + WIDE)
  const wa = waLink(store, `Hi ${store.name}, `)
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 px-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] pointer-events-none">
      <div className="max-w-[420px] md:max-w-6xl mx-auto flex items-center justify-end gap-3">
        <nav aria-label="Shop" className="g-pill pointer-events-auto md:hidden flex-1 h-[60px] rounded-full p-1.5" style={{ '--g-pill': '30 26 24', '--g-pill-a': 0.6 } as CSSProperties}>
          <div className="relative h-full flex">
            <motion.span
              aria-hidden="true" className="absolute inset-y-0 rounded-full bg-[var(--sf-accent)]"
              initial={false}
              animate={{ left: `${active * unit}%`, width: `${WIDE * unit}%` }}
              transition={spring && !reduce ? { type: 'spring', stiffness: 300, damping: 22 } : { duration: 0.15 }}
            />
            {tabs.map(({ label, Icon, run, to }, i) => {
              const on = i === active
              const cls = `relative h-full min-w-0 rounded-full flex items-center justify-center gap-1.5 transition-[flex] duration-300 ${on ? 'text-[var(--sf-accent-ink)]' : 'text-white'}`
              const style = { flex: `${on ? WIDE : 1} 1 0%` }
              const inner = <><Icon size={20} weight={on ? 'fill' : 'regular'} />{on && <span className="text-[13px] font-semibold">{label}</span>}</>
              return to ? (
                <Go key={label} to={to} preview={preview} aria-label={label} className={cls} style={style} onClick={() => setActive(i)}>{inner}</Go>
              ) : (
                <button key={label} type="button" aria-label={label} aria-current={on ? 'true' : undefined} className={cls} style={style} onClick={() => { setActive(i); run?.() }}>{inner}</button>
              )
            })}
          </div>
        </nav>
        {wa && (
          <a href={preview ? undefined : wa} target="_blank" rel="noopener noreferrer" aria-label="Chat on WhatsApp"
            className="g-wa g-pulse g-press relative z-0 pointer-events-auto w-[60px] h-[60px] rounded-full flex items-center justify-center flex-shrink-0">
            <WhatsappLogo size={26} />
          </a>
        )}
      </div>
    </div>
  )
}

export function MiniFooter({ store, preview }: { store: StorePageStore; preview?: boolean }) {
  const link = 'underline underline-offset-2 py-2'
  return (
    <footer className="px-4 pt-10 pb-4 text-center text-xs text-[var(--sf-muted)]">
      <p>© {new Date().getFullYear()} {store.name}</p>
      <p className="mt-2 flex justify-center gap-4">
        <Go to="/" preview={preview} className={link}>Made with Catalog</Go>
        <Go to="/privacy" preview={preview} className={link}>Privacy</Go>
        <Go to="/terms" preview={preview} className={link}>Terms</Go>
      </p>
    </footer>
  )
}
