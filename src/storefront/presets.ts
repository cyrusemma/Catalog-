/**
 * Ready-made choices for shop owners: the setup guide's business types and
 * feels, colour themes, font pairs and page layouts. `buildGuidedDesign` turns
 * the guide's answers into a finished design with the owner's photos in place.
 */
import {
  SECTION_DEFAULTS, TEMPLATES, getTemplate, newSectionId, optionsFrom,
  type FaqItem, type Section, type SectionProps, type SectionType, type StoreDesign, type TemplateId,
} from './design'
import { samplePictures, sampleKind, type SampleKind } from './samples'

// ─── What the shop sells ────────────────────────────────────────────────────

export type SellMode = 'order' | 'preorder' | 'book'

export interface BusinessCopy {
  headline: string
  subtext: string
  notice: string
  featured: string
  catalog: string
  aboutTitle: string
  aboutPlaceholder: string
  banner: { title: string; text: string; button: string }
  gallery: string
  hours: string
  contact: { title: string; text: string; button: string }
  faq: FaqItem[]
}

export interface BusinessType {
  id: string
  label: string
  examples: string
  /** Saved to stores.business_category. */
  category: string
  /** Best templates first. */
  templates: TemplateId[]
  sell: SellMode
  samples: SampleKind
  copy: BusinessCopy
  /** Sections the guide ticks for this business. */
  sections: SectionType[]
}

const deliveryFaq: FaqItem = { q: 'Do you deliver?', a: 'Yes. The delivery fee depends on where you are; we confirm it on WhatsApp before you pay.' }
const payFaq: FaqItem = { q: 'How do I pay?', a: 'Send your order on WhatsApp. We confirm the total and you pay by Mobile Money or cash on delivery.' }

export const BUSINESS_TYPES: BusinessType[] = [
  {
    id: 'food', label: 'Food & catering', examples: 'Jollof, waakye, small chops, home cooking', category: 'Food & Catering',
    templates: ['kitchen', 'bold', 'fresh', 'glass-tropic'], sell: 'order', samples: 'groceries',
    sections: ['notice', 'featured', 'about', 'hours', 'faq'],
    copy: {
      headline: 'Home-cooked, hot and on time', subtext: 'Fresh food made to order and delivered to you.', notice: 'Orders for today close at 6pm.',
      featured: 'Most ordered', catalog: 'Menu', aboutTitle: 'From our kitchen', aboutPlaceholder: 'Who cooks, what you’re known for, the dish people come back for.',
      banner: { title: 'Feeding a crowd?', text: 'Party packs and office lunches.', button: 'See the menu' },
      gallery: 'From our kitchen', hours: 'When we cook & deliver',
      contact: { title: 'Hungry?', text: 'Send your order on WhatsApp and we’ll confirm the time.', button: 'Order on WhatsApp' },
      faq: [deliveryFaq, { q: 'Can I order for a party?', a: 'Yes. Message us at least two days ahead for large orders.' }, payFaq],
    },
  },
  {
    id: 'drinks', label: 'Drinks & juice', examples: 'Sobolo, smoothies, yogurt, juice', category: 'Drinks & Juice',
    templates: ['glass-ruby', 'fresh', 'bold', 'glass-tropic'], sell: 'order', samples: 'drinks',
    sections: ['notice', 'featured', 'about', 'hours', 'faq'],
    copy: {
      headline: 'Cold, fresh and properly made', subtext: 'Natural drinks, bottled fresh and delivered chilled.', notice: 'Bottled fresh every morning.',
      featured: 'Today’s favourites', catalog: 'All drinks', aboutTitle: 'How we make it', aboutPlaceholder: 'What goes into each bottle and why it tastes better.',
      banner: { title: 'Planning a party?', text: 'Crates and bulk packs for events.', button: 'See all drinks' },
      gallery: 'Fresh from the fridge', hours: 'Delivery & opening hours',
      contact: { title: 'Ordering for an event?', text: 'We do bulk orders for parties, offices and weddings.', button: 'Chat on WhatsApp' },
      faq: [deliveryFaq, { q: 'How long do the drinks keep?', a: 'Keep them in the fridge and drink within three days for the best taste.' }, payFaq],
    },
  },
  {
    id: 'fruit', label: 'Fruit & healthy food', examples: 'Fruit cups, salads, platters', category: 'Fruit & Healthy Food',
    templates: ['glass-tropic', 'fresh', 'bold'], sell: 'order', samples: 'fruit',
    sections: ['notice', 'featured', 'hours', 'faq'],
    copy: {
      headline: 'Fresh fruit, zero stress', subtext: 'Ripe, washed and cut fresh to order.', notice: 'Cut fresh to order.',
      featured: 'Ripe today', catalog: 'All fruit', aboutTitle: 'Why we’re different', aboutPlaceholder: 'Where your fruit comes from and how you keep it fresh.',
      banner: { title: 'Fruit platters for events', text: 'Birthdays, meetings and parties.', button: 'Order a platter' },
      gallery: 'Fresh today', hours: 'Delivery & opening hours',
      contact: { title: 'Ordering for a group?', text: 'We do platters and bulk packs.', button: 'Chat on WhatsApp' },
      faq: [deliveryFaq, payFaq],
    },
  },
  {
    id: 'bakery', label: 'Cakes & pastries', examples: 'Birthday cakes, pastries, cupcakes', category: 'Cakes & Pastries',
    templates: ['glow', 'glass-candy', 'kitchen', 'editorial'], sell: 'preorder', samples: 'general',
    sections: ['notice', 'featured', 'about', 'gallery', 'faq'],
    copy: {
      headline: 'Cakes made for your moment', subtext: 'Birthdays, weddings and sweet treats, baked to order.', notice: 'Order cakes at least 3 days ahead.',
      featured: 'Customer favourites', catalog: 'Cakes & treats', aboutTitle: 'About the baker', aboutPlaceholder: 'Who bakes, how long you’ve been baking, what you love making.',
      banner: { title: 'Planning a celebration?', text: 'Tell us the date and the theme.', button: 'See our cakes' },
      gallery: 'Cakes we’ve made', hours: 'Pickup & delivery',
      contact: { title: 'Want a custom cake?', text: 'Send your idea, date and size on WhatsApp.', button: 'Plan my cake' },
      faq: [{ q: 'How far ahead should I order?', a: 'At least three days for cakes, a week for weddings.' }, deliveryFaq, { q: 'Can you copy a design I saw?', a: 'Yes. Send us the picture and we’ll quote you.' }],
    },
  },
  {
    id: 'fashion', label: 'Clothing & fashion', examples: 'Dresses, T-shirts, kente, made-to-order', category: 'Fashion & Apparel',
    templates: ['glass-ivory', 'studio', 'atelier', 'editorial'], sell: 'order', samples: 'fashion',
    sections: ['notice', 'featured', 'about', 'gallery', 'faq'],
    copy: {
      headline: 'Made to be worn everywhere', subtext: 'New pieces every week, delivered to your door.', notice: 'New collection out now.',
      featured: 'New in', catalog: 'Shop all', aboutTitle: 'About the brand', aboutPlaceholder: 'Who you design for, how pieces are made, how sizing runs.',
      banner: { title: 'The new collection', text: 'Fresh pieces, limited sizes.', button: 'Shop new in' },
      gallery: 'Seen on our customers', hours: 'Delivery & fittings',
      contact: { title: 'Need your size?', text: 'Send your measurements and we’ll help you choose.', button: 'Chat on WhatsApp' },
      faq: [{ q: 'How do I know my size?', a: 'Message us your measurements and we’ll tell you which size fits.' }, deliveryFaq, { q: 'Can I exchange?', a: 'Yes, within three days if the item is unworn.' }],
    },
  },
  {
    id: 'shoes', label: 'Shoes, bags & accessories', examples: 'Sneakers, bags, watches, sunglasses', category: 'Shoes & Bags',
    templates: ['studio', 'glass-clear', 'editorial', 'market'], sell: 'order', samples: 'general',
    sections: ['notice', 'featured', 'faq'],
    copy: {
      headline: 'Step out in something new', subtext: 'Original pieces, fair prices, fast delivery.', notice: 'New stock just landed.',
      featured: 'Popular right now', catalog: 'Shop all', aboutTitle: 'About us', aboutPlaceholder: 'Where your stock comes from and why customers trust you.',
      banner: { title: 'Fresh drops', text: 'Limited pairs, first come first served.', button: 'Shop now' },
      gallery: 'Our customers', hours: 'Delivery & pickup',
      contact: { title: 'Looking for a size or colour?', text: 'Ask us on WhatsApp and we’ll check.', button: 'Chat on WhatsApp' },
      faq: [{ q: 'Are they original?', a: 'Yes. Ask us for more photos or a video before you buy.' }, deliveryFaq, payFaq],
    },
  },
  {
    id: 'perfume', label: 'Perfume & fragrance', examples: 'Perfume oils, body mists, gift sets', category: 'Perfume & Fragrance',
    templates: ['glass-amber', 'maison', 'editorial'], sell: 'order', samples: 'perfume',
    sections: ['notice', 'featured', 'about', 'faq'],
    copy: {
      headline: 'Wear the golden hour', subtext: 'Long-lasting scents for every mood.', notice: 'New arrivals in store.',
      featured: 'Signature scents', catalog: 'All scents', aboutTitle: 'Our story', aboutPlaceholder: 'The notes you love and how each fragrance is chosen.',
      banner: { title: 'The gift set edit', text: 'Wrapped and ready to give.', button: 'Shop gift sets' },
      gallery: 'In the collection', hours: 'Delivery & opening hours',
      contact: { title: 'Not sure which scent?', text: 'Tell us what you usually wear and we’ll suggest one.', button: 'Ask on WhatsApp' },
      faq: [{ q: 'How long does it last?', a: 'Most of our scents last 8 hours or more on skin.' }, deliveryFaq, payFaq],
    },
  },
  {
    id: 'beauty', label: 'Beauty & skincare', examples: 'Lip gloss, skincare, makeup', category: 'Beauty & Cosmetics',
    templates: ['glass-candy', 'glow', 'editorial'], sell: 'order', samples: 'beauty',
    sections: ['notice', 'featured', 'about', 'faq'],
    copy: {
      headline: 'Glow that stays put', subtext: 'Beauty you’ll actually use, delivered fast.', notice: 'New shades just in.',
      featured: 'Bestsellers', catalog: 'Shop', aboutTitle: 'About us', aboutPlaceholder: 'What you believe about beauty and why you started.',
      banner: { title: 'Build your routine', text: 'Bundles made to work together.', button: 'Shop bundles' },
      gallery: 'Real results', hours: 'Delivery & opening hours',
      contact: { title: 'Get a routine made for you', text: 'Tell us your skin or hair type on WhatsApp.', button: 'Chat on WhatsApp' },
      faq: [{ q: 'Are your products original?', a: 'Yes. Every product comes sealed from the brand or an official distributor.' }, { q: 'Which one suits me?', a: 'Message us a photo or your skin type and we’ll recommend one.' }, deliveryFaq],
    },
  },
  {
    id: 'hair', label: 'Hair & wigs', examples: 'Wigs, bundles, hair care', category: 'Hair & Wigs',
    templates: ['glass-candy', 'glow', 'studio'], sell: 'order', samples: 'beauty',
    sections: ['notice', 'featured', 'gallery', 'faq'],
    copy: {
      headline: 'Hair that turns heads', subtext: 'Wigs, bundles and care, ready to wear.', notice: 'Free styling on wigs this week.',
      featured: 'Bestsellers', catalog: 'Shop hair', aboutTitle: 'About us', aboutPlaceholder: 'Where your hair comes from and how you care for it.',
      banner: { title: 'Ready to wear', text: 'Pre-plucked, pre-styled, delivered.', button: 'Shop wigs' },
      gallery: 'Our customers', hours: 'Delivery & pickup',
      contact: { title: 'Need help choosing?', text: 'Send us a photo of the look you want.', button: 'Chat on WhatsApp' },
      faq: [{ q: 'Is it human hair?', a: 'Each product says the hair type. Ask us for a video before you buy.' }, deliveryFaq, payFaq],
    },
  },
  {
    id: 'services', label: 'Services & appointments', examples: 'Barber, braids, nails, makeup, repairs, photography', category: 'Services & Appointments',
    templates: ['glass-night', 'services'], sell: 'book', samples: 'services',
    sections: ['notice', 'about', 'gallery', 'hours', 'faq'],
    copy: {
      headline: 'Book in seconds, look your best', subtext: 'Pick a service and send us a time on WhatsApp.', notice: 'Appointments Monday to Saturday.',
      featured: 'Popular services', catalog: 'Services & prices', aboutTitle: 'About us', aboutPlaceholder: 'Who does the work, how long you’ve done it, what to expect.',
      banner: { title: 'Walk-ins welcome', text: 'Or book ahead and skip the wait.', button: 'See prices' },
      gallery: 'Our work', hours: 'Hours & location',
      contact: { title: 'Not sure what you need?', text: 'Describe it on WhatsApp and we’ll tell you the price.', button: 'Chat on WhatsApp' },
      faq: [{ q: 'How do I book?', a: 'Tap Book next to a service. WhatsApp opens with it typed in, and we reply with a time.' }, { q: 'Do I pay a deposit?', a: 'For long appointments we ask for a small deposit by Mobile Money to hold your slot.' }],
    },
  },
  {
    id: 'electronics', label: 'Phones & electronics', examples: 'Phones, laptops, accessories, gadgets', category: 'Electronics & Tech',
    templates: ['glass-clear', 'market', 'bold'], sell: 'order', samples: 'general',
    sections: ['notice', 'featured', 'hours', 'faq'],
    copy: {
      headline: 'The latest tech, fair prices', subtext: 'Original gadgets with warranty and fast delivery.', notice: 'All items come with a warranty.',
      featured: 'Popular right now', catalog: 'All products', aboutTitle: 'Why buy from us', aboutPlaceholder: 'Where your stock comes from and the warranty you give.',
      banner: { title: 'Upgrade day', text: 'Trade in your old phone.', button: 'Shop phones' },
      gallery: 'In store', hours: 'Delivery & opening hours',
      contact: { title: 'Questions before you buy?', text: 'Ask us about any product on WhatsApp.', button: 'Chat on WhatsApp' },
      faq: [{ q: 'Is there a warranty?', a: 'Yes. Ask us how long for the item you want.' }, deliveryFaq, payFaq],
    },
  },
  {
    id: 'groceries', label: 'Groceries & provisions', examples: 'Rice, oil, toiletries, foodstuff', category: 'Groceries & Provisions',
    templates: ['glass-leaf', 'market', 'fresh'], sell: 'order', samples: 'groceries',
    sections: ['notice', 'featured', 'hours', 'faq'],
    copy: {
      headline: 'Your weekly shop, sorted', subtext: 'Everyday essentials delivered to your door.', notice: 'Same-day delivery before 4pm.',
      featured: 'Restock essentials', catalog: 'Everything in store', aboutTitle: 'About us', aboutPlaceholder: 'Where you are and who you deliver to.',
      banner: { title: 'Bulk and save', text: 'Better prices when you buy by the carton.', button: 'Shop now' },
      gallery: 'Our shop', hours: 'Delivery & opening hours',
      contact: { title: 'Can’t find something?', text: 'Send us your list and we’ll tell you what we have.', button: 'Send your list' },
      faq: [deliveryFaq, { q: 'Can I send my whole list?', a: 'Yes. Send it on WhatsApp and we’ll reply with the total.' }, payFaq],
    },
  },
  {
    id: 'home', label: 'Home & decor', examples: 'Furniture, candles, kitchenware', category: 'Home & Decor',
    templates: ['editorial', 'maison', 'market'], sell: 'order', samples: 'general',
    sections: ['notice', 'featured', 'about', 'gallery'],
    copy: {
      headline: 'Make your space feel like you', subtext: 'Pieces for every room, delivered with care.', notice: 'New pieces every week.',
      featured: 'Bestsellers', catalog: 'Shop the home', aboutTitle: 'Our story', aboutPlaceholder: 'Who chooses the pieces and what makes them special.',
      banner: { title: 'The living room edit', text: 'Pieces that work together.', button: 'Shop now' },
      gallery: 'In real homes', hours: 'Delivery & showroom',
      contact: { title: 'Need help styling a room?', text: 'Send us a photo and we’ll suggest pieces.', button: 'Chat on WhatsApp' },
      faq: [deliveryFaq, payFaq],
    },
  },
  {
    id: 'jewelry', label: 'Jewellery', examples: 'Rings, beads, waist beads, chains', category: 'Jewelry & Accessories',
    templates: ['maison', 'glass-amber', 'atelier', 'editorial'], sell: 'order', samples: 'general',
    sections: ['notice', 'featured', 'about', 'gallery', 'faq'],
    copy: {
      headline: 'Pieces you’ll keep forever', subtext: 'Handpicked jewellery for every day and every occasion.', notice: 'Free gift wrapping.',
      featured: 'Signature pieces', catalog: 'The collection', aboutTitle: 'Our story', aboutPlaceholder: 'How pieces are made or chosen, and what they’re made of.',
      banner: { title: 'Made to gift', text: 'Wrapped and ready.', button: 'Shop gifts' },
      gallery: 'Worn by you', hours: 'Delivery & pickup',
      contact: { title: 'Want something custom?', text: 'Tell us your idea on WhatsApp.', button: 'Chat on WhatsApp' },
      faq: [{ q: 'Will it tarnish?', a: 'Each piece lists its material. Keep it dry and it lasts.' }, deliveryFaq],
    },
  },
  {
    id: 'crafts', label: 'Art, crafts & gifts', examples: 'Paintings, prints, handmade gifts', category: 'Art & Crafts',
    templates: ['editorial', 'bold', 'glass-clear'], sell: 'preorder', samples: 'general',
    sections: ['notice', 'featured', 'about', 'gallery', 'faq'],
    copy: {
      headline: 'Made by hand, made for you', subtext: 'Original pieces and custom orders.', notice: 'Custom orders take 5 to 7 days.',
      featured: 'Favourites', catalog: 'Shop the work', aboutTitle: 'About the maker', aboutPlaceholder: 'Who makes the work, and how.',
      banner: { title: 'Custom orders open', text: 'Tell us your idea.', button: 'See the work' },
      gallery: 'Recent work', hours: 'Delivery & pickup',
      contact: { title: 'Have an idea?', text: 'Describe it on WhatsApp and we’ll quote you.', button: 'Start a custom order' },
      faq: [{ q: 'How long does a custom order take?', a: 'Usually five to seven days. We confirm when you order.' }, deliveryFaq],
    },
  },
  {
    id: 'general', label: 'A bit of everything', examples: 'Mixed goods, gifts, a general shop', category: 'Mixed / General goods',
    templates: ['market', 'glass-clear', 'bold'], sell: 'order', samples: 'general',
    sections: ['notice', 'featured', 'hours', 'faq'],
    copy: {
      headline: 'Everything you need, one shop', subtext: 'Good prices and quick delivery.', notice: 'New stock every week.',
      featured: 'Popular right now', catalog: 'All products', aboutTitle: 'About us', aboutPlaceholder: 'Who you are and what you sell.',
      banner: { title: 'New this week', text: 'Fresh stock just in.', button: 'Shop now' },
      gallery: 'Our shop', hours: 'Delivery & opening hours',
      contact: { title: 'Questions before you buy?', text: 'Ask us anything on WhatsApp.', button: 'Chat on WhatsApp' },
      faq: [deliveryFaq, payFaq],
    },
  },
]

export const getBusiness = (id?: string | null) => BUSINESS_TYPES.find(b => b.id === id)

/** The guide's business type for a sign-up category. */
export function businessFromCategory(category?: string | null): BusinessType {
  const c = (category || '').toLowerCase()
  return BUSINESS_TYPES.find(b => b.category.toLowerCase() === c)
    ?? BUSINESS_TYPES.find(b => c && c.includes(b.id))
    ?? BUSINESS_TYPES.find(b => b.id === 'general')!
}

/** Sample pictures and products that match the shop. */
export const samplesFor = (design: StoreDesign): SampleKind => getBusiness(design.business)?.samples ?? sampleKind(design.template)

// ─── The feel of the shop ───────────────────────────────────────────────────

export type FeelId = 'bright' | 'soft' | 'luxury' | 'clean' | 'bold'

export const FEELS: { id: FeelId; label: string; hint: string; swatch: [string, string, string] }[] = [
  { id: 'bright', label: 'Bright & fun', hint: 'Sunny colours, big photos', swatch: ['#FFE03D', '#E8550A', '#2FD07A'] },
  { id: 'soft', label: 'Soft & calm', hint: 'Gentle colours, lots of space', swatch: ['#FBF2F1', '#B4507A', '#F0DCDD'] },
  { id: 'luxury', label: 'Dark & luxurious', hint: 'Deep colours, elegant type', swatch: ['#121110', '#C9A667', '#3A2830'] },
  { id: 'clean', label: 'Clean & simple', hint: 'White space, easy to scan', swatch: ['#FFFFFF', '#2459D8', '#E1E4EA'] },
  { id: 'bold', label: 'Bold & loud', hint: 'Big type, strong contrast', swatch: ['#0F0F0F', '#D3263A', '#FFFFFF'] },
]

const TEMPLATE_FEELS: Record<TemplateId, FeelId[]> = {
  'glass-amber': ['luxury'], 'glass-leaf': ['clean', 'bright'], 'glass-ivory': ['soft', 'luxury'], 'glass-candy': ['bright', 'soft'],
  'glass-tropic': ['bright'], 'glass-ruby': ['bold', 'luxury'], 'glass-night': ['luxury', 'bold'], 'glass-clear': ['bold', 'clean'],
  editorial: ['clean', 'luxury'], bold: ['bold', 'bright'], atelier: ['luxury'],
  fresh: ['bright', 'clean'], kitchen: ['soft', 'clean'], maison: ['luxury', 'soft'], studio: ['bold', 'clean'],
  glow: ['soft'], market: ['clean'], services: ['clean', 'soft'],
}

/** Templates that suit the answers, best first. Booking shops only get booking designs. */
export function rankTemplates(business: BusinessType, feel: FeelId | null, sell: SellMode, count = 4): TemplateId[] {
  const booking = sell === 'book'
  return TEMPLATES
    .filter(t => (t.products === 'services') === booking)
    .map((t, order) => {
      const i = business.templates.indexOf(t.id)
      const fit = i < 0 ? 0 : 10 - i * 2
      const mood = feel && TEMPLATE_FEELS[t.id].includes(feel) ? (TEMPLATE_FEELS[t.id][0] === feel ? 9 : 6) : 0
      return { id: t.id, score: fit + mood, order }
    })
    .sort((a, b) => b.score - a.score || a.order - b.order)
    .slice(0, count)
    .map(x => x.id)
}

// ─── Colour themes, font pairs ──────────────────────────────────────────────

export interface ColorTheme { name: string; accent: string; background: string }

export const COLOR_THEMES: ColorTheme[] = [
  { name: 'Citrus', accent: '#E8601C', background: '#FFF6EC' },
  { name: 'Hibiscus', accent: '#C2185B', background: '#FFF0F4' },
  { name: 'Forest', accent: '#2F7D46', background: '#F1F6EF' },
  { name: 'Ocean', accent: '#0E7490', background: '#EDF7F9' },
  { name: 'Royal', accent: '#2B4ACB', background: '#F3F5FC' },
  { name: 'Blush', accent: '#B4507A', background: '#FBEFF1' },
  { name: 'Espresso', accent: '#8A5530', background: '#F6EFE7' },
  { name: 'Mono', accent: '#111111', background: '#FFFFFF' },
  { name: 'Kente gold', accent: '#D4A017', background: '#1B140B' },
  { name: 'Midnight', accent: '#7C6CF2', background: '#0E0F1A' },
  { name: 'Lagoon', accent: '#14B8A6', background: '#071A1A' },
  { name: 'Wine', accent: '#E0507A', background: '#22070F' },
]

export interface FontPair { name: string; display: string; body: string }

export const FONT_PAIRS: FontPair[] = [
  { name: 'Elegant', display: 'Cormorant Garamond', body: 'Jost' },
  { name: 'Magazine', display: 'Bodoni Moda', body: 'Inter' },
  { name: 'Warm', display: 'DM Serif Display', body: 'Hanken Grotesk' },
  { name: 'Soft', display: 'Instrument Serif', body: 'DM Sans' },
  { name: 'Friendly', display: 'Bricolage Grotesque', body: 'DM Sans' },
  { name: 'Modern', display: 'Space Grotesk', body: 'Inter' },
  { name: 'Clean', display: 'Manrope', body: 'Inter' },
  { name: 'Round', display: 'Poppins', body: 'Poppins' },
  { name: 'Loud', display: 'Archivo Black', body: 'Inter' },
  { name: 'Wide', display: 'Syne', body: 'Inter' },
  { name: 'Sweet', display: 'Pacifico', body: 'Poppins' },
  { name: 'Storybook', display: 'Fraunces', body: 'Lora' },
]

// ─── Page layouts ───────────────────────────────────────────────────────────

export interface PageLayout { id: string; name: string; hint: string; sections: SectionType[] }

export const PAGE_LAYOUTS: PageLayout[] = [
  { id: 'shop', name: 'Shop first', hint: 'Products straight away', sections: ['hero', 'notice', 'catalog', 'featured', 'contact'] },
  { id: 'story', name: 'Story first', hint: 'Who you are, then what you sell', sections: ['hero', 'about', 'featured', 'catalog', 'gallery', 'contact'] },
  { id: 'menu', name: 'Menu', hint: 'Menu, hours and questions', sections: ['hero', 'notice', 'catalog', 'hours', 'faq', 'contact'] },
  { id: 'booking', name: 'Booking', hint: 'Prices, your work, then book', sections: ['hero', 'notice', 'catalog', 'gallery', 'hours', 'faq', 'contact'] },
  { id: 'lookbook', name: 'Lookbook', hint: 'Photos up front', sections: ['hero', 'banner', 'featured', 'catalog', 'gallery', 'about', 'contact'] },
  { id: 'full', name: 'Everything', hint: 'Every section, ready to fill', sections: ['hero', 'notice', 'featured', 'catalog', 'banner', 'about', 'gallery', 'hours', 'faq', 'contact'] },
]

const make = (type: SectionType, props: SectionProps): Section => ({ id: newSectionId(type), type, props })

/** Default content for a new section: the business's wording, else the template's, else a generic one. */
export function sectionFor(type: SectionType, design: StoreDesign): Section {
  const c = getBusiness(design.business)?.copy
  const fromTemplate = getTemplate(design.template).defaultSections().find(x => x.type === type)?.props
  const props: SectionProps = c ? copyProps(type, c) : { ...(fromTemplate ?? SECTION_DEFAULTS[type]()) }
  if (type === 'banner' && !props.image) props.image = samplePictures(samplesFor(design))[0]
  return make(type, props)
}

function copyProps(type: SectionType, c: BusinessCopy): SectionProps {
  switch (type) {
    case 'hero': return { headline: c.headline, buttonLabel: 'Shop now' }
    case 'notice': return { text: c.notice }
    case 'featured': return { title: c.featured }
    case 'catalog': return { title: c.catalog, showSearch: true }
    case 'about': return { title: c.aboutTitle, text: '' }
    case 'banner': return { title: c.banner.title, text: c.banner.text, buttonLabel: c.banner.button }
    case 'gallery': return { title: c.gallery, images: [] }
    case 'hours': return { title: c.hours }
    case 'faq': return { title: 'Good to know', items: c.faq.map(i => ({ ...i })) }
    case 'contact': return { title: c.contact.title, text: c.contact.text, buttonLabel: c.contact.button }
  }
}

/**
 * Put the page in a layout's order. Sections already there keep their content;
 * missing ones are added; the rest move to the end, hidden, so nothing is lost.
 */
export function applyLayout(design: StoreDesign, layout: PageLayout): Section[] {
  const left = [...design.sections]
  const take = (type: SectionType) => {
    const i = left.findIndex(x => x.type === type)
    return i < 0 ? null : left.splice(i, 1)[0]
  }
  const ordered = layout.sections.map(type => {
    const found = take(type)
    return found ? { ...found, hidden: false } : sectionFor(type, design)
  })
  return [...ordered, ...left.map(x => (x.type === 'catalog' ? x : { ...x, hidden: true }))]
}

// ─── The setup guide ────────────────────────────────────────────────────────

export type GuideSection = 'notice' | 'featured' | 'about' | 'banner' | 'gallery' | 'hours' | 'faq'

export interface GuideAnswers {
  business: string
  sell: SellMode
  feel: FeelId | null
  template: TemplateId
  sections: GuideSection[]
  headline: string
  notice: string
  about: string
  /** Uploaded pictures, main photo first. */
  photos: string[]
  /** '' = the template's own colour. */
  accent: string
  background: string
}

export function defaultAnswers(business: BusinessType, about: string): GuideAnswers {
  const sell = business.sell
  return {
    business: business.id, sell, feel: null,
    template: rankTemplates(business, null, sell, 1)[0],
    sections: business.sections.filter((x): x is GuideSection => x !== 'hero' && x !== 'catalog' && x !== 'contact'),
    headline: business.copy.headline, notice: business.copy.notice, about,
    photos: [], accent: '', background: '',
  }
}

/** Where each uploaded photo goes, in the order the guide fills them. */
export function photoPlan(a: Pick<GuideAnswers, 'photos' | 'sections' | 'about'>) {
  const rest = a.photos.slice(1)
  const about = a.sections.includes('about') && a.about.trim() ? rest.shift() : undefined
  const banner = a.sections.includes('banner') ? rest.shift() : undefined
  return { hero: a.photos[0] as string | undefined, about, banner, gallery: a.sections.includes('gallery') ? rest : [] }
}

/** A finished design from the guide's answers. */
export function buildGuidedDesign(a: GuideAnswers): StoreDesign {
  const business = getBusiness(a.business) ?? BUSINESS_TYPES[BUSINESS_TYPES.length - 1]
  const c = business.copy
  const t = getTemplate(a.template)
  const has = (x: GuideSection) => a.sections.includes(x)
  const photos = photoPlan(a)
  const booking = a.sell === 'book'
  const kind = business.samples

  const faq = [...c.faq]
  if (a.sell === 'preorder' && !faq.some(i => /ahead/i.test(i.q))) {
    faq.unshift({ q: 'How far ahead should I order?', a: 'Please order at least two days ahead. We confirm the date on WhatsApp.' })
  }

  const list: Section[] = [
    make('hero', {
      headline: a.headline.trim() || c.headline,
      buttonLabel: booking ? 'Book on WhatsApp' : a.sell === 'preorder' ? 'Order ahead' : t.products === 'menu' ? 'See the menu' : 'Shop now',
      ...(photos.hero ? { image: photos.hero } : {}),
    }),
  ]
  if (has('notice') && a.notice.trim()) list.push(make('notice', { text: a.notice.trim() }))
  const featured = has('featured') ? make('featured', { title: c.featured }) : null
  const catalog = make('catalog', { title: c.catalog, showSearch: !['menu', 'services'].includes(t.products) })
  if (booking) list.push(catalog); else { if (featured) list.push(featured); list.push(catalog) }
  if (booking && featured) list.push(featured)
  if (has('banner')) {
    list.push(make('banner', { title: c.banner.title, text: c.banner.text, buttonLabel: c.banner.button, image: photos.banner || samplePictures(kind)[1] }))
  }
  if (has('about') && a.about.trim()) {
    list.push(make('about', { title: c.aboutTitle, text: a.about.trim(), ...(photos.about ? { image: photos.about } : {}) }))
  }
  if (has('gallery')) {
    // No sample pictures here: a gallery says "this is our work", so it waits for real photos.
    list.push(make('gallery', { title: c.gallery, images: photos.gallery }))
  }
  if (has('hours')) list.push(make('hours', { title: c.hours }))
  if (has('faq')) list.push(make('faq', { title: booking ? 'Before you book' : 'Good to know', items: faq }))
  list.push(make('contact', { title: c.contact.title, text: c.contact.text, buttonLabel: c.contact.button }))

  return {
    template: t.id,
    business: business.id,
    accent: a.accent,
    options: { ...optionsFrom(null), background: a.background },
    sections: list,
  }
}
