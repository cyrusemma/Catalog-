/**
 * Finds words on a shop page that are still a template's sample text, such as
 * "Pressed fresh every morning" on a jewellery shop. The design editor and the
 * store dashboard list them so the merchant changes them (or says they fit).
 */
import { SECTION_DEFAULTS, SECTION_INFO, TEMPLATES, type SectionType, type StoreDesign } from './design'
import { BUSINESS_TYPES } from './presets'

export interface SampleHit {
  sectionId: string
  sectionLabel: string
  text: string
}

/** Short, neutral labels that suit any shop; never flagged. */
const GENERIC = new Set([
  'shop now', 'shop', 'shop all', 'shop new in', 'new in', 'new arrivals', 'bestsellers', 'shop bestsellers',
  'popular right now', 'all products', 'products', 'featured', 'gallery', 'about us', 'our story',
  'about the brand', 'good to know', 'your questions', 'the collection', 'discover the collection',
  'chat on whatsapp', 'order on whatsapp', 'order by whatsapp', 'ask on whatsapp', 'start an order',
  'message us', 'contact us', 'view all', 'ready?', 'hours & location', 'when & where',
  'opening hours & delivery', 'delivery & opening hours',
].map(x => x.toLowerCase()))

/** The old default line every new shop got. */
export const DEFAULT_TAGLINES = ['discover amazing products', 'discover amazing products brought to you by cyrus']

const norm = (x: string) => x.trim().replace(/\s+/g, ' ').toLowerCase()

let templateWords: Set<string> | null = null
/** Every piece of sample text the templates and generic sections start with. */
function templateSamples(): Set<string> {
  if (templateWords) return templateWords
  const out = new Set<string>()
  const add = (v: unknown) => { if (typeof v === 'string' && v.trim()) out.add(norm(v)) }
  const sections = [
    ...TEMPLATES.flatMap(t => t.defaultSections()),
    ...(Object.keys(SECTION_DEFAULTS) as SectionType[]).map(type => ({ props: SECTION_DEFAULTS[type]() })),
  ]
  for (const sec of sections) {
    const p = sec.props
    add(p.headline); add(p.subtext); add(p.text); add(p.title); add(p.buttonLabel)
    p.items?.forEach(i => { add(i.q); add(i.a) })
  }
  templateWords = out
  return out
}

/**
 * Guide wording split by business: `own` was written for this shop's kind of
 * business, so it's never flagged; `other` (food copy on a salon) always is.
 */
function businessSamples(business?: string): { own: Set<string>; other: Set<string> } {
  const own = new Set<string>()
  const other = new Set<string>()
  for (const b of BUSINESS_TYPES) {
    const c = b.copy
    const words = [c.headline, c.subtext, c.notice, c.featured, c.catalog, c.aboutTitle, c.banner.title, c.banner.text,
      c.banner.button, c.gallery, c.hours, c.contact.title, c.contact.text, c.contact.button, ...c.faq.flatMap(i => [i.q, i.a])]
    for (const w of words) if (w?.trim()) (b.id === business ? own : other).add(norm(w))
  }
  for (const w of own) other.delete(w)
  return { own, other }
}

/** Sample text still showing on the page, in page order. Kept lines are skipped. */
export function findSampleText(design: StoreDesign | null | undefined): SampleHit[] {
  if (!design) return []
  const stock = templateSamples()
  const { own, other: foreign } = businessSamples(design.business)
  const kept = new Set((design.options?.keptText ?? []).map(norm))
  const hits: SampleHit[] = []
  for (const sec of design.sections) {
    if (sec.hidden) continue
    const p = sec.props
    const values = [p.headline, p.subtext, p.text, p.title, p.buttonLabel, ...(p.items ?? []).flatMap(i => [i.q, i.a])]
    for (const v of values) {
      if (typeof v !== 'string' || !v.trim()) continue
      const n = norm(v)
      if (GENERIC.has(n) || kept.has(n) || own.has(n)) continue
      if (stock.has(n) || foreign.has(n)) hits.push({ sectionId: sec.id, sectionLabel: SECTION_INFO[sec.type].label, text: v.trim() })
    }
  }
  return hits
}

export const isDefaultTagline = (tagline?: string | null) => !!tagline && DEFAULT_TAGLINES.includes(norm(tagline))
