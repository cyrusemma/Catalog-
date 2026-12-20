/**
 * The "Liquid glass" templates and the three other styles (Editorial, Bold,
 * After dark) from the Catalog design file. They bring their own header, tab
 * bar and product page; see ImmersiveStore and ImmersiveProduct.
 */
import amber from './scenes/amber.webp'
import leaf from './scenes/leaf.webp'
import ivory from './scenes/ivory.webp'
import candy from './scenes/candy.webp'
import tropic from './scenes/tropic.webp'
import ruby from './scenes/ruby.webp'
import night from './scenes/night.webp'
import clear from './scenes/clear.webp'
import editorial from './scenes/editorial.webp'
import bold from './scenes/bold.webp'
import atelier from './scenes/atelier.webp'
import type { Palette, Section, SectionProps, SectionType, Template } from './design'

type Make = (type: SectionType, props?: SectionProps) => Section

const INTER = 'Inter:wght@400;500;600;700'
const body = "'Inter', 'Hanken Grotesk', sans-serif"

/** Dark glass: white text on a tinted dark sheet, the same day and night. */
const darkTone = (bg: string, accent: string): Palette => ({
  bg, surface: 'rgba(255,255,255,0.08)', text: '#FFFFFF', muted: 'rgba(255,255,255,0.72)', border: 'rgba(255,255,255,0.22)', accent,
})
/** Ivory glass: ink text on a pale sheet. */
const lightTone = (bg: string, accent: string): Palette => ({
  bg, surface: 'rgba(255,255,255,0.72)', text: '#17181B', muted: '#575A61', border: 'rgba(23,24,27,0.12)', accent,
})

export const glassTemplates = (s: Make): Template[] => [
  {
    id: 'glass-amber', family: 'glass', name: 'Amber glass', bestFor: 'Perfume, candles, luxury', scene: amber,
    description: 'Dark amber glass over a golden-hour photo. For a fragrance shop that feels premium.',
    fonts: { display: "'Cormorant Garamond', serif", body, google: ['Cormorant+Garamond:wght@500;600', INTER] },
    headingStyle: { fontWeight: 600 },
    light: darkTone('#1E1206', '#B9771C'), dark: darkTone('#1E1206', '#B9771C'),
    glow: ['#C8892B', '#7A430F', '#1B0F05'],
    radius: 22, imageRatio: '5 / 4', hero: 'glass', products: 'cards',
    defaultSections: () => [
      s('hero', { headline: 'Wear the golden hour' }), s('notice', { text: 'New arrivals' }),
      s('featured', { title: 'Bestsellers' }), s('catalog', { title: 'All scents', showSearch: true }),
      s('about', { title: 'Our story', text: 'Tell customers what your house is about: the notes you love and how each fragrance is chosen.' }),
      s('contact', { title: 'Not sure which scent?', text: 'Tell us what you usually wear and we’ll suggest one.', buttonLabel: 'Ask on WhatsApp' }),
    ],
  },
  {
    id: 'glass-leaf', family: 'glass', name: 'Leaf glass', bestFor: 'Groceries, provisions', scene: leaf,
    description: 'Bright market photo under clear, pale glass. Made for quick weekly restocks.',
    fonts: { display: "'Bricolage Grotesque', sans-serif", body, google: ['Bricolage+Grotesque:opsz,wght@12..96,600..800', INTER] },
    light: lightTone('#EEF1EC', '#1F8A4C'), dark: darkTone('#0C1A11', '#1F8A4C'),
    glow: ['#8FD0A4', '#F5E9B8', '#E2C24E'],
    radius: 22, imageRatio: '5 / 4', hero: 'glass', products: 'cards',
    defaultSections: () => [
      s('hero', { headline: 'Your weekly shop, sorted' }), s('notice', { text: 'Order on WhatsApp' }),
      s('featured', { title: 'Restock essentials' }), s('catalog', { title: 'Everything in store', showSearch: true }),
      s('hours', { title: 'Delivery & opening hours' }),
      s('contact', { title: 'Can’t find something?', text: 'Send us your list and we’ll tell you what we have.', buttonLabel: 'Send your list' }),
    ],
  },
  {
    id: 'glass-ivory', family: 'glass', name: 'Ivory glass', bestFor: 'Dresses, kente, fashion', scene: ivory,
    description: 'Editorial serif and ivory glass over a fabric backdrop. For a label that sells made-to-order pieces.',
    fonts: { display: "'Playfair Display', serif", body, google: ['Playfair+Display:wght@500;600', INTER] },
    headingStyle: { fontWeight: 600 },
    light: lightTone('#F4EEEA', '#8A1538'), dark: darkTone('#1D0D10', '#A81E48'),
    glow: ['#D58FA3', '#F3DFC2', '#C9A24E'],
    radius: 22, imageRatio: '1 / 1', hero: 'glass', products: 'cards',
    defaultSections: () => [
      s('hero', { headline: 'Made to be worn everywhere' }), s('notice', { text: 'New collection' }),
      s('featured', { title: 'New arrivals' }), s('catalog', { title: 'The collection', showSearch: true }),
      s('about', { title: 'The atelier', text: 'Who you design for, how pieces are made, and how long a custom order takes.' }),
      s('contact', { title: 'Want a custom fit?', text: 'Send your measurements on WhatsApp.', buttonLabel: 'Send measurements' }),
    ],
  },
  {
    id: 'glass-candy', family: 'glass', name: 'Candy glass', bestFor: 'Lip gloss, beauty, skincare', scene: candy,
    description: 'Pink, glossy and playful, with extra-wide type. For beauty brands built on shades.',
    fonts: { display: "'Syne', sans-serif", body, google: ['Syne:wght@700;800', INTER] },
    headingStyle: { fontWeight: 800 },
    light: lightTone('#F8EBF0', '#D6336C'), dark: darkTone('#240D18', '#D6336C'),
    glow: ['#F08DB4', '#E9D9FF', '#C9A6F5'],
    radius: 22, imageRatio: '5 / 4', hero: 'glass', products: 'cards',
    defaultSections: () => [
      s('hero', { headline: 'Shine that stays put' }), s('notice', { text: 'New shades' }),
      s('featured', { title: 'Shop the shine' }), s('catalog', { title: 'All products', showSearch: true }),
      s('faq', { title: 'Your questions', items: [{ q: 'Which shade suits me?', a: 'Message us a photo and we’ll suggest two or three.' }] }),
      s('contact', { title: 'Need help choosing?', text: 'We’ll match you to a shade on WhatsApp.', buttonLabel: 'Chat on WhatsApp' }),
    ],
  },
  {
    id: 'glass-tropic', family: 'glass', name: 'Tropic glass', bestFor: 'Fruit, smoothies, healthy food', scene: tropic,
    description: 'Sunny and heavy-set, with bright orange buttons. For fresh fruit and campus delivery.',
    fonts: { display: "'Outfit', sans-serif", body, google: ['Outfit:wght@700;800', INTER] },
    headingStyle: { fontWeight: 800, letterSpacing: '-0.02em' },
    light: lightTone('#F6F1E6', '#E8550A'), dark: darkTone('#1A1207', '#E8550A'),
    glow: ['#F7A76B', '#E4F4DC', '#7CC48E'],
    radius: 22, imageRatio: '5 / 4', hero: 'glass', products: 'cards',
    defaultSections: () => [
      s('hero', { headline: 'Fresh fruit, zero stress' }), s('notice', { text: 'Cut fresh to order' }),
      s('featured', { title: 'Ripe today' }), s('catalog', { title: 'All fruit', showSearch: true }),
      s('hours', { title: 'Delivery & opening hours' }),
      s('contact', { title: 'Ordering for a group?', text: 'We do platters and bulk packs.', buttonLabel: 'Chat on WhatsApp' }),
    ],
  },
  {
    id: 'glass-ruby', family: 'glass', name: 'Ruby glass', bestFor: 'Sobolo, juice, yogurt, drinks', scene: ruby,
    description: 'Deep hibiscus glass over ice-cold bottles. For drinks brands.',
    fonts: { display: "'Space Grotesk', sans-serif", body, google: ['Space+Grotesk:wght@600;700', INTER] },
    light: darkTone('#2A0713', '#D81B60'), dark: darkTone('#2A0713', '#D81B60'),
    glow: ['#D81B60', '#E2622B', '#3A0818'],
    radius: 22, imageRatio: '5 / 4', hero: 'glass', products: 'cards',
    defaultSections: () => [
      s('hero', { headline: 'Cold, local, properly made' }), s('notice', { text: 'Bottled fresh' }),
      s('featured', { title: 'Today’s chill' }), s('catalog', { title: 'All drinks', showSearch: true }),
      s('hours', { title: 'Delivery & opening hours' }),
      s('contact', { title: 'Planning a party?', text: 'Ask about crates and bulk packs.', buttonLabel: 'Chat on WhatsApp' }),
    ],
  },
  {
    id: 'glass-night', family: 'glass', name: 'Night glass', bestFor: 'Barbers, braiders, any service', scene: night,
    description: 'A booking-first design: each service has a Book button, and clients ask for a day and time on WhatsApp.',
    fonts: { display: "'Manrope', sans-serif", body, google: ['Manrope:wght@700;800', INTER] },
    light: darkTone('#07191A', '#0E9384'), dark: darkTone('#07191A', '#0E9384'),
    glow: ['#14B8A6', '#0B5E59', '#04100F'],
    radius: 22, imageRatio: '1 / 1', hero: 'glass', products: 'services',
    defaultSections: () => [
      s('hero', { headline: 'Fresh cut. No waiting.' }), s('notice', { text: 'Book on WhatsApp' }),
      s('catalog', { title: 'Book a service', showSearch: true }),
      s('hours', { title: 'Hours & location' }),
      s('faq', { title: 'Before you book', items: [{ q: 'How do I book?', a: 'Pick a service, choose a day and time, and send it on WhatsApp. We reply to confirm.' }] }),
      s('contact', { title: 'Something else in mind?', text: 'Describe it on WhatsApp and we’ll tell you the price.', buttonLabel: 'Chat on WhatsApp' }),
    ],
  },
  {
    id: 'glass-clear', family: 'glass', name: 'Clear glass', bestFor: 'Tech, gifts, anything', scene: clear,
    description: 'Violet bubbles behind clear glass. Works for any shop that wants to look modern.',
    fonts: { display: "'Archivo', sans-serif", body, google: [INTER] },
    light: darkTone('#0D0A2B', '#6D4AE8'), dark: darkTone('#0D0A2B', '#6D4AE8'),
    glow: ['#6D4AE8', '#1E3FAE', '#0B0824'],
    radius: 22, imageRatio: '5 / 4', hero: 'glass', products: 'cards',
    defaultSections: () => [
      s('hero', {}), s('notice', { text: 'New in' }), s('featured', { title: 'Popular right now' }),
      s('catalog', { title: 'Shop all', showSearch: true }), s('hours', { title: 'Delivery & opening hours' }),
      s('contact', { title: 'Questions before you buy?', text: 'Ask us anything on WhatsApp.', buttonLabel: 'Chat on WhatsApp' }),
    ],
  },
  {
    id: 'editorial', family: 'editorial', name: 'Editorial', bestFor: 'Perfume, jewellery, homeware', scene: editorial,
    description: 'A magazine layout: ivory paper, big italic serif and one strong photo.',
    fonts: { display: "'Bodoni Moda', serif", body, google: ['Bodoni+Moda:ital,opsz,wght@0,6..96,400..600;1,6..96,400..600', INTER] },
    headingStyle: { fontWeight: 400, letterSpacing: '-0.02em' },
    light: { bg: '#F4F1EA', surface: '#ECE7DD', text: '#16130F', muted: '#6A6358', border: '#CFC8BA', accent: '#16130F' },
    dark: { bg: '#14120F', surface: '#1E1B17', text: '#F1ECE2', muted: '#A79F91', border: '#39342C', accent: '#F1ECE2' },
    glow: ['#F4F1EA', '#F4F1EA', '#F4F1EA'],
    radius: 0, imageRatio: '4 / 5', hero: 'editorial', products: 'editorial',
    defaultSections: () => [
      s('hero', { buttonLabel: 'Shop the edit' }), s('notice', { text: 'The new edit' }),
      s('featured', { title: 'Bestsellers' }), s('catalog', { title: 'The collection', showSearch: false }),
      s('about', { title: 'Our story', text: 'What you make, where it comes from and why it matters.' }),
      s('contact', { title: 'Order by WhatsApp', text: 'We reply with price, delivery and timing.', buttonLabel: 'Start an order' }),
    ],
  },
  {
    id: 'bold', family: 'bold', name: 'Bold', bestFor: 'Fruit, snacks, campus brands', scene: bold,
    description: 'Loud yellow, thick black outlines and hard shadows. Fun and fast.',
    fonts: { display: "'Archivo Black', sans-serif", body, google: ['Archivo+Black', INTER] },
    headingStyle: { textTransform: 'uppercase', fontWeight: 400, letterSpacing: '-0.02em' },
    light: { bg: '#FFE03D', surface: '#FFFFFF', text: '#0F0F0F', muted: '#3F3B2A', border: '#0F0F0F', accent: '#2FD07A' },
    dark: { bg: '#FFE03D', surface: '#FFFFFF', text: '#0F0F0F', muted: '#3F3B2A', border: '#0F0F0F', accent: '#2FD07A' },
    glow: ['#FFE03D', '#FFE03D', '#FFE03D'],
    radius: 0, imageRatio: '1 / 1', hero: 'bold', products: 'grid',
    defaultSections: () => [
      s('hero', {}), s('notice', { text: 'Fast delivery' }), s('catalog', { title: 'Fresh today', showSearch: false }),
      s('hours', { title: 'When & where' }),
      s('contact', { title: 'Ready?', text: 'Send your order and we’ll confirm the time.', buttonLabel: 'Order on WhatsApp' }),
    ],
  },
  {
    id: 'atelier', family: 'atelier', name: 'After dark', bestFor: 'Evening wear, boutique fashion', scene: atelier,
    description: 'A black and gold boutique with a tall opening photo and elegant, narrow serif type.',
    fonts: { display: "'Instrument Serif', serif", body, google: ['Instrument+Serif:ital@0;1', INTER] },
    headingStyle: { fontWeight: 400 },
    light: { bg: '#0D0B0A', surface: '#171412', text: '#F5EFE6', muted: '#A89F92', border: '#37302A', accent: '#C9A667' },
    dark: { bg: '#0D0B0A', surface: '#171412', text: '#F5EFE6', muted: '#A89F92', border: '#37302A', accent: '#C9A667' },
    glow: ['#0D0B0A', '#0D0B0A', '#0D0B0A'],
    radius: 0, imageRatio: '3 / 4', hero: 'atelier', products: 'lookbook',
    defaultSections: () => [
      s('hero', { headline: 'Dressed for the late hours', buttonLabel: 'Shop the edit' }), s('notice', { text: 'Evening collection' }),
      s('featured', { title: 'The edit' }), s('catalog', { title: 'All pieces', showSearch: false }),
      s('about', { title: 'The atelier', text: 'How pieces are made, how long they take and how fittings work.' }),
      s('contact', { title: 'Private fittings', text: 'Book a time by WhatsApp.', buttonLabel: 'Chat with the atelier' }),
    ],
  },
]
