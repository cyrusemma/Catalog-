/**
 * Sample pictures and products (files in /public/samples). They fill a new
 * shop's preview so the owner can see the finished look, then swap in their own.
 */
import type { Product } from '../types'
import type { TemplateId } from './design'

export type SampleKind = 'perfume' | 'fashion' | 'beauty' | 'fruit' | 'drinks' | 'groceries' | 'services' | 'general'

export const SAMPLE_KINDS: { kind: SampleKind; label: string }[] = [
  { kind: 'perfume', label: 'Perfume' },
  { kind: 'fashion', label: 'Fashion' },
  { kind: 'beauty', label: 'Beauty' },
  { kind: 'fruit', label: 'Fruit' },
  { kind: 'drinks', label: 'Drinks' },
  { kind: 'groceries', label: 'Groceries' },
  { kind: 'services', label: 'Services' },
  { kind: 'general', label: 'General' },
]

export const scene = (name: string) => `/samples/scenes/${name}.webp`
export const SCENES = ['perfume', 'market', 'dress', 'lip-gloss', 'fruit', 'drinks', 'barber', 'bubbles'].map(scene)
export const samplePictures = (kind: SampleKind) => Array.from({ length: 9 }, (_, i) => `/samples/${kind}/${i + 1}.webp`)

/** [picture number, name, category, price] */
const LISTS: Record<SampleKind, [number, string, string, number][]> = {
  perfume: [[1, 'Amber perfume', 'Women', 450], [3, 'Black and gold perfume', 'Men', 620], [2, 'Rose perfume', 'Women', 380], [4, 'Oud perfume', 'Men', 780], [6, 'Green tea mist', 'Body mists', 180], [9, 'Gift set', 'Gift sets', 550]],
  fashion: [[1, 'Kente wrap dress', 'Dresses', 680], [5, 'Emerald maxi dress', 'Dresses', 540], [2, 'Satin slip dress', 'Evening', 590], [8, 'Velvet gown', 'Evening', 850], [6, 'Ankara two-piece', 'Two-piece', 480], [7, 'White shirt dress', 'Dresses', 320]],
  beauty: [[1, 'Pink lip gloss', 'Gloss', 85], [2, 'Nude lip gloss', 'Gloss', 85], [4, 'Lip oil', 'Lip oils', 95], [7, 'Lip liner and gloss', 'Liners', 120], [6, 'Gloss gift box', 'Bundles', 220], [9, 'Peach shimmer gloss', 'Gloss', 90]],
  fruit: [[1, 'Pineapple', 'Whole fruit', 25], [2, 'Mangoes', 'Whole fruit', 40], [3, 'Watermelon slices', 'Cut fruit', 20], [9, 'Fruit cup', 'Cut fruit', 20], [4, 'Pawpaw', 'Whole fruit', 30], [8, 'Fresh coconut', 'Drinks', 15]],
  drinks: [[1, 'Sobolo', 'Sobolo', 15], [8, 'Pineapple ginger juice', 'Juices', 18], [2, 'Orange juice', 'Juices', 18], [4, 'Strawberry smoothie', 'Smoothies', 30], [7, 'Mint lemonade', 'Juices', 20], [3, 'Iced coffee', 'Iced drinks', 28]],
  groceries: [[1, 'Rice', 'Staples', 165], [2, 'Cooking oil', 'Cooking', 98], [3, 'Crate of eggs', 'Breakfast', 60], [4, 'Sliced bread', 'Breakfast', 22], [7, 'Tomato paste', 'Cooking', 18], [9, 'Oats', 'Breakfast', 35]],
  services: [[1, 'Haircut and beard', 'Barbering', 60], [2, 'Knotless braids', 'Braids', 350], [3, 'Makeup', 'Makeup', 250], [4, 'Photo shoot', 'Photography', 500], [8, 'Sewing and alterations', 'Tailoring', 120], [7, 'Phone repair', 'Repairs', 150]],
  general: [[4, 'Grey backpack', 'Bags', 180], [7, 'Leather shoes', 'Shoes', 300], [1, 'Watch gift set', 'Accessories', 250], [2, 'Keyboard and mouse', 'Tech', 220], [3, 'Striped vest', 'Clothing', 130], [5, 'Mini backpack', 'Bags', 150]],
}

const KIND_BY_TEMPLATE: Record<TemplateId, SampleKind> = {
  'glass-amber': 'perfume', 'glass-leaf': 'groceries', 'glass-ivory': 'fashion', 'glass-candy': 'beauty', 'glass-tropic': 'fruit',
  'glass-ruby': 'drinks', 'glass-night': 'services', 'glass-clear': 'general',
  editorial: 'perfume', bold: 'fruit', atelier: 'fashion',
  fresh: 'drinks', kitchen: 'groceries', maison: 'perfume', studio: 'fashion', glow: 'beauty', market: 'general', services: 'services',
}
export const sampleKind = (template: TemplateId): SampleKind => KIND_BY_TEMPLATE[template]

/** Products for the editor preview only; customers never see these. */
export function sampleProducts(template: TemplateId, kind: SampleKind = sampleKind(template)): Product[] {
  return LISTS[kind].map(([n, title, category, price], i) => ({
    id: `sample-${kind}-${n}`, title, slug: '', description: '', images: [`/samples/${kind}/${n}.webp`], selling_price: price,
    stock: 10, stock_status: 'in_stock', delivery_fee: 0, category, category_id: null, sizes: [], colors: [],
    is_featured: i < 4, is_published: true, created_at: '',
  }))
}

/** Rows for the products table: hidden drafts the owner renames, reprices and re-photographs. */
export function sampleProductRows(template: TemplateId, storeId: string, kind?: SampleKind) {
  return sampleProducts(template, kind).map(p => ({
    title: p.title,
    slug: `${p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${Math.random().toString(36).slice(2, 8)}`,
    category: p.category,
    images: p.images.map(src => window.location.origin + src),
    selling_price: p.selling_price,
    stock: 10,
    stock_status: 'in_stock',
    delivery_fee: 0,
    sizes: [],
    colors: [],
    is_featured: p.is_featured,
    is_published: false,
    store_id: storeId,
  }))
}
