/**
 * Store design: which template a merchant's shop uses, an optional custom
 * accent colour, and the page sections in order. Saved as JSON in
 * `stores.design`. A store with no design keeps the classic storefront.
 */

import { glassTemplates } from './glassTemplates'

export type GlassTemplateId = 'glass-amber' | 'glass-leaf' | 'glass-ivory' | 'glass-candy' | 'glass-tropic' | 'glass-ruby' | 'glass-night' | 'glass-clear'
export type TemplateId = GlassTemplateId | 'editorial' | 'bold' | 'atelier' | 'fresh' | 'kitchen' | 'maison' | 'studio' | 'glow' | 'market' | 'services'

export type SectionType = 'hero' | 'notice' | 'featured' | 'catalog' | 'about' | 'banner' | 'gallery' | 'hours' | 'faq' | 'contact'

export interface FaqItem { q: string; a: string }

export interface SectionProps {
  headline?: string
  subtext?: string
  buttonLabel?: string
  text?: string
  title?: string
  location?: string
  showSearch?: boolean
  items?: FaqItem[]
  /** Picture for this section. Empty = the store's or template's own; NO_IMAGE = none. */
  image?: string
  /** Pictures of a gallery section. */
  images?: string[]
}

export const NO_IMAGE = 'none'
/** The picture a section shows, after the owner's choice and the fallback. */
export const sectionImage = (choice: string | undefined, fallback?: string) =>
  choice === NO_IMAGE ? undefined : choice || fallback || undefined

export interface Section {
  id: string
  type: SectionType
  hidden?: boolean
  props: SectionProps
}

/** Extra settings. Glass and motion ones only affect liquid glass templates. */
export interface DesignOptions {
  /** Font choices; empty = the template's own. */
  displayFont?: string
  bodyFont?: string
  /** Background colour (#rrggbb), used day and night; empty = the template's own. */
  background?: string
  /** Corner roundness in px; missing = the template's own. */
  radius?: number
  /** Frosted surfaces. Off = solid panels, lighter on older phones. */
  glass: boolean
  /** 0 to 40 px */
  blur: number
  /** 0 (clear) to 100 (solid) */
  tint: number
  springBar: boolean
  parallax: boolean
  blurIn: boolean
  /** Shape of product photos; empty = the template's own. */
  photoShape?: PhotoShape
  /** Sample lines the merchant said fit their shop, so the editor stops flagging them. */
  keptText?: string[]
}

export type PhotoShape = '' | 'square' | 'tall' | 'portrait' | 'wide'
export const PHOTO_SHAPES: Record<Exclude<PhotoShape, ''>, { label: string; ratio: string }> = {
  square: { label: 'Square', ratio: '1 / 1' },
  tall: { label: 'Tall', ratio: '4 / 5' },
  portrait: { label: 'Extra tall', ratio: '3 / 4' },
  wide: { label: 'Wide', ratio: '5 / 4' },
}

export const DEFAULT_OPTIONS: DesignOptions = { glass: true, blur: 24, tint: 55, springBar: true, parallax: true, blurIn: false }

export interface StoreDesign {
  template: TemplateId
  /** What the shop sells, from the setup guide (picks sample pictures and wording). */
  business?: string
  /** Custom accent colour (#rrggbb). Empty = the template's own colour. */
  accent?: string
  options?: DesignOptions
  sections: Section[]
}

export interface Palette {
  bg: string
  surface: string
  text: string
  muted: string
  border: string
  accent: string
}

export type ProductLayout = 'cards' | 'menu' | 'editorial' | 'lookbook' | 'grid' | 'services'
export type HeroStyle = 'photo-card' | 'menu-board' | 'cinematic' | 'statement' | 'arch' | 'banner' | 'booking' | 'glass' | 'editorial' | 'bold' | 'atelier'

/** 'classic' templates use the standard shop header and product page; the rest bring their own. */
export type TemplateFamily = 'classic' | 'glass' | 'editorial' | 'bold' | 'atelier'

export interface Template {
  id: TemplateId
  /** Missing = classic. */
  family?: TemplateFamily
  /** Photo for the template picker, and the backdrop until the shop adds its own. */
  scene?: string
  /** Opening photo until the shop adds one, when the picker shows something else. */
  photo?: string
  /** Colours of the soft light behind a product. */
  glow?: [string, string, string]
  name: string
  bestFor: string
  description: string
  fonts: { display: string; body: string; google: string[] }
  /** CSS for headings beyond the font: e.g. wide uppercase for Studio. */
  headingStyle?: { textTransform?: 'uppercase'; letterSpacing?: string; fontStretch?: string; fontWeight?: number }
  light: Palette
  dark: Palette
  radius: number
  imageRatio: string
  hero: HeroStyle
  products: ProductLayout
  defaultSections: () => Section[]
}

let seq = 0
export const newSectionId = (type: SectionType) => `${type}-${Date.now().toString(36)}-${(seq++).toString(36)}`

const s = (type: SectionType, props: SectionProps = {}): Section => ({ id: newSectionId(type), type, props })

export const TEMPLATES: Template[] = [
  ...glassTemplates(s),
  {
    id: 'fresh',
    name: 'Fresh',
    bestFor: 'Juice, smoothies, drinks',
    description: 'Bright and juicy. Big rounded photos and a menu people can scan in seconds.',
    fonts: { display: "'Bricolage Grotesque', sans-serif", body: "'Hanken Grotesk', sans-serif", google: ['Bricolage+Grotesque:opsz,wght@12..96,600..800'] },
    light: { bg: '#F4FAF3', surface: '#FFFFFF', text: '#14301E', muted: '#5A7262', border: '#D8E8D9', accent: '#E8601C' },
    dark: { bg: '#0F1A13', surface: '#16241B', text: '#EAF4EC', muted: '#9DB5A4', border: '#24382A', accent: '#FF8A3D' },
    radius: 28,
    imageRatio: '1 / 1',
    hero: 'photo-card',
    products: 'cards',
    defaultSections: () => [
      s('hero', { buttonLabel: 'See the menu' }),
      s('notice', { text: 'Pressed fresh every morning. Order before 2pm for same-day delivery.' }),
      s('featured', { title: 'Today’s favourites' }),
      s('catalog', { title: 'Menu', showSearch: false }),
      s('about', { title: 'Why we make it fresh', text: 'Real fruit, no added sugar, nothing from concentrate. Tell us a little about where your fruit comes from and how you make each bottle.' }),
      s('hours', { title: 'Opening hours & delivery' }),
      s('contact', { title: 'Ordering for an event?', text: 'We do bulk orders for parties, offices and weddings.', buttonLabel: 'Chat on WhatsApp' }),
    ],
  },
  {
    id: 'kitchen',
    name: 'Kitchen',
    bestFor: 'Food, home cooking, catering',
    description: 'Reads like a menu board: dishes grouped by course with prices on the right.',
    fonts: { display: "'DM Serif Display', serif", body: "'Hanken Grotesk', sans-serif", google: ['DM+Serif+Display'] },
    light: { bg: '#FAF6EF', surface: '#FFFFFF', text: '#2A1D14', muted: '#7A6656', border: '#E8DCCB', accent: '#B83A1E' },
    dark: { bg: '#17110D', surface: '#211913', text: '#F3E9DD', muted: '#B5A391', border: '#33271E', accent: '#E2603F' },
    radius: 14,
    imageRatio: '1 / 1',
    hero: 'menu-board',
    products: 'menu',
    defaultSections: () => [
      s('hero', { buttonLabel: 'View menu' }),
      s('notice', { text: 'Orders for tomorrow close at 8pm.' }),
      s('catalog', { title: 'Menu', showSearch: false }),
      s('about', { title: 'From our kitchen', text: 'Share the story behind your food: who cooks it, what makes it special, and the dish people always come back for.' }),
      s('hours', { title: 'When we cook & deliver' }),
      s('faq', { title: 'Good to know', items: [
        { q: 'Do you deliver?', a: 'Yes. Delivery fees depend on your area; we confirm on WhatsApp.' },
        { q: 'Can I order for a party?', a: 'Yes, message us at least two days ahead for large orders.' },
      ] }),
      s('contact', { title: 'Hungry?', text: 'Send your order on WhatsApp and we’ll confirm the time.', buttonLabel: 'Order on WhatsApp' }),
    ],
  },
  {
    id: 'maison',
    name: 'Maison',
    bestFor: 'Perfume, fragrance, luxury',
    description: 'Dark, quiet and expensive-looking. Large photos and lots of space around each bottle.',
    fonts: { display: "'Cormorant Garamond', serif", body: "'Jost', sans-serif", google: ['Cormorant+Garamond:wght@500;600', 'Jost:wght@300;400;500'] },
    light: { bg: '#F5F1EA', surface: '#FBF8F3', text: '#1D1A17', muted: '#6F665C', border: '#E2DACE', accent: '#8E6B38' },
    dark: { bg: '#121110', surface: '#1B1917', text: '#EEE7DC', muted: '#A39A8D', border: '#2C2925', accent: '#CDAA72' },
    radius: 2,
    imageRatio: '4 / 5',
    hero: 'cinematic',
    products: 'editorial',
    defaultSections: () => [
      s('hero', { buttonLabel: 'Discover the collection' }),
      s('featured', { title: 'Signature scents' }),
      s('about', { title: 'Our story', text: 'Tell customers what your house is about: the notes you love, where your oils come from, and how each fragrance is chosen.' }),
      s('catalog', { title: 'The collection', showSearch: false }),
      s('contact', { title: 'Not sure which scent?', text: 'Tell us what you usually wear and we’ll suggest one.', buttonLabel: 'Ask on WhatsApp' }),
    ],
  },
  {
    id: 'studio',
    name: 'Studio',
    bestFor: 'T-shirts, dresses, shoes, fashion',
    description: 'A lookbook: bold type and tall photos that show the fit.',
    fonts: { display: "'Archivo', sans-serif", body: "'Hanken Grotesk', sans-serif", google: [] },
    headingStyle: { textTransform: 'uppercase', fontStretch: '125%', fontWeight: 800, letterSpacing: '-0.01em' },
    light: { bg: '#FFFFFF', surface: '#F3F3F1', text: '#111111', muted: '#666666', border: '#E4E4E0', accent: '#D3263A' },
    dark: { bg: '#000000', surface: '#141414', text: '#F5F5F5', muted: '#9A9A9A', border: '#262626', accent: '#FF4757' },
    radius: 0,
    imageRatio: '3 / 4',
    hero: 'statement',
    products: 'lookbook',
    defaultSections: () => [
      s('hero', { buttonLabel: 'Shop new in' }),
      s('featured', { title: 'New in' }),
      s('catalog', { title: 'Shop all', showSearch: true }),
      s('about', { title: 'About the brand', text: 'Who you design for, how pieces are made, and how sizing runs.' }),
      s('contact', { title: 'Need your size?', text: 'Message us with your measurements and we’ll help.', buttonLabel: 'Chat on WhatsApp' }),
    ],
  },
  {
    id: 'glow',
    name: 'Glow',
    bestFor: 'Beauty, skincare, hair',
    description: 'Soft and calm, with gentle colours and room for routines and tips.',
    fonts: { display: "'Instrument Serif', serif", body: "'Hanken Grotesk', sans-serif", google: ['Instrument+Serif'] },
    light: { bg: '#FBF2F1', surface: '#FFFFFF', text: '#3A2230', muted: '#8A6B79', border: '#F0DCDD', accent: '#B4507A' },
    dark: { bg: '#1A1216', surface: '#24191F', text: '#F6E8EE', muted: '#BC9DAB', border: '#3A2830', accent: '#E07BA4' },
    radius: 22,
    imageRatio: '4 / 5',
    hero: 'arch',
    products: 'cards',
    defaultSections: () => [
      s('hero', { buttonLabel: 'Shop bestsellers' }),
      s('featured', { title: 'Bestsellers' }),
      s('catalog', { title: 'Shop', showSearch: true }),
      s('faq', { title: 'Your questions', items: [
        { q: 'Are your products original?', a: 'Yes. Say where you source from so customers can trust you.' },
        { q: 'Which one suits my skin?', a: 'Message us your skin type and we’ll recommend a routine.' },
      ] }),
      s('about', { title: 'About us', text: 'What you believe about beauty and why you started.' }),
      s('contact', { title: 'Get a routine made for you', text: 'Tell us your skin or hair type on WhatsApp.', buttonLabel: 'Chat on WhatsApp' }),
    ],
  },
  {
    id: 'market',
    name: 'Market',
    bestFor: 'Mixed goods, electronics, a bit of everything',
    description: 'Clean and practical. Search, sort and lots of products on one screen, grouped by category.',
    fonts: { display: "'Archivo', sans-serif", body: "'Hanken Grotesk', sans-serif", google: [] },
    light: { bg: '#F5F6F8', surface: '#FFFFFF', text: '#14171F', muted: '#5E6573', border: '#E1E4EA', accent: '#2459D8' },
    dark: { bg: '#0E1016', surface: '#171A22', text: '#ECEEF3', muted: '#98A0B0', border: '#262A35', accent: '#5B86F0' },
    radius: 12,
    imageRatio: '1 / 1',
    hero: 'banner',
    products: 'grid',
    defaultSections: () => [
      s('hero', {}),
      s('catalog', { title: 'All products', showSearch: true }),
      s('featured', { title: 'Popular right now' }),
      s('hours', { title: 'Delivery & opening hours' }),
      s('contact', { title: 'Questions before you buy?', text: 'Ask us anything about a product on WhatsApp.', buttonLabel: 'Chat on WhatsApp' }),
    ],
  },
  {
    id: 'services',
    name: 'Appointments',
    bestFor: 'Hair, tailoring, repairs, any service',
    description: 'A price list with a Book button on every service. Clients book on WhatsApp with the service already typed in.',
    fonts: { display: "'Fraunces', serif", body: "'Hanken Grotesk', sans-serif", google: ['Fraunces:opsz,wght@9..144,500..700'] },
    light: { bg: '#F2F4F1', surface: '#FFFFFF', text: '#17231F', muted: '#5C6B66', border: '#DCE3DF', accent: '#1F6F5C' },
    dark: { bg: '#0F1513', surface: '#17201D', text: '#E8EFEC', muted: '#9AABA5', border: '#26322E', accent: '#4FB79A' },
    radius: 16,
    imageRatio: '1 / 1',
    hero: 'booking',
    products: 'services',
    defaultSections: () => [
      s('hero', { buttonLabel: 'Book on WhatsApp' }),
      s('notice', { text: 'Appointments Monday to Saturday. Walk-ins welcome when we’re free.' }),
      s('catalog', { title: 'Services & prices', showSearch: false }),
      s('about', { title: 'About us', text: 'Tell clients who does the work, how long you’ve been doing it and what to expect at an appointment.' }),
      s('hours', { title: 'Hours & location' }),
      s('faq', { title: 'Before you book', items: [
        { q: 'How do I book?', a: 'Tap Book next to a service. WhatsApp opens with the service filled in, and we reply with a time.' },
        { q: 'Do you come to me?', a: 'Say whether you offer home service and what it costs.' },
      ] }),
      s('contact', { title: 'Not sure what you need?', text: 'Describe it on WhatsApp and we’ll tell you the price.', buttonLabel: 'Chat on WhatsApp' }),
    ],
  },
]

export const getTemplate = (id: string | undefined | null): Template =>
  TEMPLATES.find(t => t.id === id) ?? TEMPLATES.find(t => t.id === 'market')!

/** The template after the owner's own overrides (photo shape). */
export function templateFor(design: StoreDesign): Template {
  const t = getTemplate(design.template)
  const shape = design.options?.photoShape
  return shape ? { ...t, imageRatio: PHOTO_SHAPES[shape].ratio } : t
}

export const isImmersive = (id: string | undefined | null) => (getTemplate(id).family ?? 'classic') !== 'classic'

/** Fonts a merchant can pick instead of the template's own. */
export const FONT_CHOICES: Record<string, { css: string; google: string }> = {
  'Cormorant Garamond': { css: "'Cormorant Garamond', serif", google: 'Cormorant+Garamond:wght@500;600' },
  'Playfair Display': { css: "'Playfair Display', serif", google: 'Playfair+Display:wght@500;600' },
  'Bodoni Moda': { css: "'Bodoni Moda', serif", google: 'Bodoni+Moda:ital,opsz,wght@0,6..96,400..600;1,6..96,400..600' },
  'Fraunces': { css: "'Fraunces', serif", google: 'Fraunces:opsz,wght@9..144,500..700' },
  'Bricolage Grotesque': { css: "'Bricolage Grotesque', sans-serif", google: 'Bricolage+Grotesque:opsz,wght@12..96,600..800' },
  'Syne': { css: "'Syne', sans-serif", google: 'Syne:wght@700;800' },
  'Outfit': { css: "'Outfit', sans-serif", google: 'Outfit:wght@700;800' },
  'Space Grotesk': { css: "'Space Grotesk', sans-serif", google: 'Space+Grotesk:wght@600;700' },
  'Manrope': { css: "'Manrope', sans-serif", google: 'Manrope:wght@700;800' },
  'DM Serif Display': { css: "'DM Serif Display', serif", google: 'DM+Serif+Display' },
  'Instrument Serif': { css: "'Instrument Serif', serif", google: 'Instrument+Serif:ital@0;1' },
  'Archivo Black': { css: "'Archivo Black', sans-serif", google: 'Archivo+Black' },
  'Poppins': { css: "'Poppins', sans-serif", google: 'Poppins:wght@600;700;800' },
  'Pacifico': { css: "'Pacifico', cursive", google: 'Pacifico' },
}
export const BODY_FONT_CHOICES: Record<string, { css: string; google: string }> = {
  'Inter': { css: "'Inter', sans-serif", google: 'Inter:wght@400;500;600;700' },
  'Hanken Grotesk': { css: "'Hanken Grotesk', sans-serif", google: '' },
  'Jost': { css: "'Jost', sans-serif", google: 'Jost:wght@300;400;500' },
  'DM Sans': { css: "'DM Sans', sans-serif", google: 'DM+Sans:opsz,wght@9..40,400..700' },
  'Poppins': { css: "'Poppins', sans-serif", google: 'Poppins:wght@400;500;600' },
  'Lora': { css: "'Lora', serif", google: 'Lora:wght@400;500;600' },
}

/** Colours after the merchant's own background choice; text flips to stay readable. */
export function paletteFor(design: StoreDesign, mode: 'light' | 'dark'): Palette {
  const t = getTemplate(design.template)
  const p = mode === 'dark' ? t.dark : t.light
  const bg = design.options?.background
  if (!bg) return p
  const text = inkOn(bg) === '#FFFFFF' ? '#FFFFFF' : '#17181B'
  const light = text !== '#FFFFFF'
  return {
    ...p, bg, text,
    surface: t.family === 'bold' ? '#FFFFFF' : light ? 'rgba(255,255,255,0.72)' : 'rgba(255,255,255,0.08)',
    muted: `color-mix(in srgb, ${text} 74%, ${bg})`,
    border: t.family === 'bold' ? p.border : `color-mix(in srgb, ${text} 18%, ${bg})`,
  }
}

/** What customers see: without the template's how-to-write-this text that the owner hasn't replaced. */
export function forCustomers(design: StoreDesign): StoreDesign {
  const hints = new Set<string>([SECTION_DEFAULTS.about().text!])
  TEMPLATES.forEach(t => t.defaultSections().forEach(x => {
    if (x.type === 'about' && x.props.text) hints.add(x.props.text)
    x.props.items?.forEach(i => { if (/\bsay\b/i.test(i.a)) hints.add(i.a) })
  }))
  return {
    ...design,
    sections: design.sections
      .filter(x => !(x.type === 'about' && hints.has(x.props.text || '')))
      .map(x => (x.props.items ? { ...x, props: { ...x.props, items: x.props.items.filter(i => !hints.has(i.a)) } } : x)),
  }
}

/** The fonts a design really uses, after the merchant's own choices. */
export function resolveFonts(design: StoreDesign): Template['fonts'] {
  const t = getTemplate(design.template)
  const d = FONT_CHOICES[design.options?.displayFont || '']
  const b = BODY_FONT_CHOICES[design.options?.bodyFont || '']
  return {
    display: d?.css ?? t.fonts.display,
    body: b?.css ?? t.fonts.body,
    google: [...t.fonts.google, ...[d?.google, b?.google].filter((g): g is string => !!g)],
  }
}

/** What a business sells, chosen at sign-up (also picks the starting template). */
export const BUSINESS_CATEGORIES = [
  'Fashion & Apparel',
  'Perfume & Fragrance',
  'Beauty & Cosmetics',
  'Groceries & Provisions',
  'Food & Catering',
  'Fruit & Healthy Food',
  'Drinks & Juice',
  'Cakes & Pastries',
  'Hair & Wigs',
  'Shoes & Bags',
  'Services & Appointments',
  'Electronics & Tech',
  'Home & Decor',
  'Jewelry & Accessories',
  'Sports & Fitness',
  'Art & Crafts',
  'Books & Stationery',
  'Mixed / General goods',
  'Other',
]

/** Suggest a template from the business category chosen at sign-up. */
export function suggestTemplate(businessCategory?: string | null): TemplateId {
  const c = (businessCategory || '').toLowerCase()
  if (c.includes('service') || c.includes('salon') || c.includes('repair') || c.includes('tailor')) return 'glass-night'
  if (c.includes('grocer') || c.includes('provision')) return 'glass-leaf'
  if (c.includes('fruit')) return 'glass-tropic'
  if (c.includes('cake') || c.includes('pastr') || c.includes('bak')) return 'glow'
  if (c.includes('wig')) return 'glass-candy'
  if (c.includes('shoe') || c.includes('bag')) return 'studio'
  if (c.includes('electronic') || c.includes('tech') || c.includes('phone')) return 'glass-clear'
  if (c.includes('home') || c.includes('decor')) return 'editorial'
  if (c.includes('food')) return 'kitchen'
  if (c.includes('fashion') || c.includes('apparel') || c.includes('jewel')) return 'glass-ivory'
  if (c.includes('beauty') || c.includes('cosmetic')) return 'glass-candy'
  if (c.includes('perfume') || c.includes('fragrance')) return 'glass-amber'
  if (c.includes('drink') || c.includes('juice') || c.includes('beverage')) return 'glass-ruby'
  return 'market'
}

export const SECTION_INFO: Record<SectionType, { label: string; hint: string }> = {
  hero: { label: 'Welcome banner', hint: 'Your name, a line about you and a big photo' },
  notice: { label: 'Notice bar', hint: 'A short line like opening times or a promo' },
  featured: { label: 'Featured products', hint: 'Products you marked as featured' },
  catalog: { label: 'All products', hint: 'Every product, with categories' },
  about: { label: 'About', hint: 'Your story in a few lines' },
  banner: { label: 'Photo banner', hint: 'A wide picture with a title and button' },
  gallery: { label: 'Photo gallery', hint: 'Show your work, your shop or happy customers' },
  hours: { label: 'Hours & delivery', hint: 'Opening hours, delivery fee, location' },
  faq: { label: 'Questions & answers', hint: 'Answer what customers always ask' },
  contact: { label: 'WhatsApp button', hint: 'A clear way to message you' },
}

export const SECTION_DEFAULTS: Record<SectionType, () => SectionProps> = {
  hero: () => ({ buttonLabel: 'Shop now' }),
  notice: () => ({ text: 'Free delivery on orders this weekend.' }),
  featured: () => ({ title: 'Featured' }),
  catalog: () => ({ title: 'Products', showSearch: true }),
  about: () => ({ title: 'About us', text: 'Tell customers who you are.' }),
  banner: () => ({ title: 'New this week', text: '', buttonLabel: 'Shop now' }),
  gallery: () => ({ title: 'Gallery', images: [] }),
  hours: () => ({ title: 'Hours & delivery' }),
  faq: () => ({ title: 'Questions', items: [{ q: 'Do you deliver?', a: 'Yes, we confirm the fee on WhatsApp.' }] }),
  contact: () => ({ title: 'Talk to us', text: 'Message us on WhatsApp.', buttonLabel: 'Chat on WhatsApp' }),
}

const SECTION_TYPES = Object.keys(SECTION_INFO) as SectionType[]
/** Sections a page can have more than once. */
export const REPEATABLE = new Set<SectionType>(['about', 'banner', 'gallery'])
const HEX = /^#[0-9a-fA-F]{6}$/

function normalizeOptions(raw: unknown): DesignOptions {
  const o = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>
  const bool = (k: 'glass' | 'springBar' | 'parallax' | 'blurIn') => (typeof o[k] === 'boolean' ? (o[k] as boolean) : DEFAULT_OPTIONS[k])
  const num = (k: 'blur' | 'tint', max: number) =>
    typeof o[k] === 'number' && Number.isFinite(o[k]) ? Math.min(max, Math.max(0, o[k] as number)) : DEFAULT_OPTIONS[k]
  return {
    displayFont: typeof o.displayFont === 'string' && o.displayFont in FONT_CHOICES ? o.displayFont : '',
    bodyFont: typeof o.bodyFont === 'string' && o.bodyFont in BODY_FONT_CHOICES ? o.bodyFont : '',
    background: typeof o.background === 'string' && HEX.test(o.background) ? o.background : '',
    ...(typeof o.radius === 'number' && Number.isFinite(o.radius) ? { radius: Math.min(36, Math.max(0, o.radius)) } : {}),
    glass: bool('glass'), blur: num('blur', 40), tint: num('tint', 100),
    springBar: bool('springBar'), parallax: bool('parallax'), blurIn: bool('blurIn'),
    photoShape: typeof o.photoShape === 'string' && o.photoShape in PHOTO_SHAPES ? (o.photoShape as PhotoShape) : '',
    ...(Array.isArray(o.keptText) ? { keptText: o.keptText.filter((x): x is string => typeof x === 'string').slice(0, 100) } : {}),
  }
}

/** Read whatever is stored and return a valid design, or null for "classic". */
export function normalizeDesign(raw: unknown): StoreDesign | null {
  if (!raw || typeof raw !== 'object') return null
  const r = raw as Record<string, unknown>
  const template = getTemplate(typeof r.template === 'string' ? r.template : null)
  const seen = new Set<SectionType>()
  const sections: Section[] = (Array.isArray(r.sections) ? r.sections : [])
    .filter((x): x is Section => !!x && typeof x === 'object' && SECTION_TYPES.includes((x as Section).type))
    .filter(x => (REPEATABLE.has(x.type) ? true : seen.has(x.type) ? false : (seen.add(x.type), true)))
    .map(x => ({ id: typeof x.id === 'string' ? x.id : newSectionId(x.type), type: x.type, hidden: !!x.hidden, props: { ...(x.props || {}) } }))
  // The product list is the heart of a shop: always present and visible.
  const catalog = sections.find(x => x.type === 'catalog')
  if (!catalog) sections.push(s('catalog', SECTION_DEFAULTS.catalog()))
  else catalog.hidden = false
  return {
    template: template.id,
    ...(typeof r.business === 'string' && r.business ? { business: r.business } : {}),
    accent: typeof r.accent === 'string' && HEX.test(r.accent) ? r.accent : '',
    options: normalizeOptions(r.options),
    sections: sections.length ? sections : template.defaultSections(),
  }
}

export const optionsFrom = (raw: unknown) => normalizeOptions(raw)

export function designForTemplate(id: TemplateId): StoreDesign {
  return { template: id, accent: '', options: normalizeOptions(null), sections: getTemplate(id).defaultSections() }
}

/** Black or white text, whichever reads better on the colour. */
export function inkOn(hex: string): string {
  const v = hex.replace('#', '')
  const [r, g, b] = [0, 2, 4].map(i => parseInt(v.slice(i, i + 2), 16) / 255)
  const lin = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
  const L = 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
  // Pick whichever gives more contrast (#111111 has a luminance of about 0.0056)
  return (L + 0.05) / 0.0556 > 1.05 / (L + 0.05) ? '#111111' : '#FFFFFF'
}

const loadedFonts = new Set<string>()
/** Load a template's Google fonts once. */
export function ensureTemplateFonts(t: { fonts: Template['fonts'] }) {
  if (typeof document === 'undefined') return
  const missing = t.fonts.google.filter(f => !loadedFonts.has(f))
  if (!missing.length) return
  missing.forEach(f => loadedFonts.add(f))
  const link = document.createElement('link')
  link.rel = 'stylesheet'
  link.href = `https://fonts.googleapis.com/css2?${missing.map(f => `family=${f}`).join('&')}&display=swap`
  document.head.appendChild(link)
}
