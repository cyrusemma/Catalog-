/**
 * The shop setup guide: a few plain questions (what you sell, how people buy,
 * the feel you want, what the page shows, your pictures and colours) that
 * build a finished design, with a live preview that updates as you answer.
 */
import { useMemo, useRef, useState, type ReactNode } from 'react'
import { toast } from 'sonner'
import {
  ArrowLeft, ArrowRight, Armchair, Basket, Cake, CalendarCheck, Check, CircleNotch, ClockCountdown, DeviceMobile, Diamond, Drop,
  Eye, ForkKnife, HairDryer, Martini, OrangeSlice, PaintBrush, Scissors, Sneaker, Sparkle, Storefront, TShirt, Truck, UploadSimple, X,
  Image as ImageIcon,
} from '@phosphor-icons/react'
import StoreView from '../../storefront/StoreView'
import PreviewFrame from '../../storefront/PreviewFrame'
import type { StorePageStore } from '../../storefront/StorePage'
import { getTemplate, type Template, type StoreDesign } from '../../storefront/design'
import {
  BUSINESS_TYPES, COLOR_THEMES, FEELS, buildGuidedDesign, defaultAnswers, getBusiness, photoPlan, rankTemplates,
  type GuideAnswers, type GuideSection, type SellMode, type BusinessType,
} from '../../storefront/presets'
import { sampleProducts } from '../../storefront/samples'
import { uploadStoreImage } from '../../lib/uploadStoreImage'
import { mainColor } from '../../lib/logoColor'
import type { Product } from '../../types'

const ICONS: Record<string, typeof Storefront> = {
  food: ForkKnife, drinks: Martini, fruit: OrangeSlice, bakery: Cake, fashion: TShirt, shoes: Sneaker, perfume: Drop, beauty: Sparkle,
  hair: HairDryer, services: Scissors, electronics: DeviceMobile, groceries: Basket, home: Armchair, jewelry: Diamond, crafts: PaintBrush, general: Storefront,
}

const SELL_MODES: { id: SellMode; label: string; hint: string; Icon: typeof Truck }[] = [
  { id: 'order', label: 'They order, I deliver', hint: 'Customers pick products and send the order on WhatsApp.', Icon: Truck },
  { id: 'preorder', label: 'They order ahead', hint: 'Made-to-order or custom items with a waiting time.', Icon: ClockCountdown },
  { id: 'book', label: 'They book an appointment', hint: 'A price list with a Book button on every service.', Icon: CalendarCheck },
]

const SECTION_CHOICES: { id: GuideSection; label: string; hint: string }[] = [
  { id: 'notice', label: 'A short notice at the top', hint: 'Delivery times, a promo or opening days' },
  { id: 'featured', label: 'Your bestsellers in a row', hint: 'Products you mark as featured' },
  { id: 'about', label: 'Your story', hint: 'A few lines about you, with a photo' },
  { id: 'banner', label: 'A big photo banner', hint: 'A wide picture with a title and button' },
  { id: 'gallery', label: 'A photo gallery', hint: 'Your work, your shop or happy customers' },
  { id: 'hours', label: 'Opening hours & delivery', hint: 'Taken from your store settings' },
  { id: 'faq', label: 'Questions & answers', hint: 'We start you with common ones you can edit' },
]

const STEPS = ['What you sell', 'How people buy', 'The look', 'Your page', 'Pictures', 'Colours', 'Done'] as const

const input = 'w-full rounded-xl border border-cream-200 dark:border-white/10 bg-white dark:bg-dark-900 px-3 py-2.5 text-sm text-dark-800 dark:text-white placeholder:text-dark-800/40 dark:placeholder:text-white/35 outline-none focus:border-brand-400'

/** A template's picture (or its type and colours) for pickers. */
export function TemplateThumb({ t, className = 'h-36' }: { t: Template; className?: string }) {
  if (t.scene) return <img src={t.scene} alt="" loading="lazy" className={`block w-full object-cover object-top ${className}`} />
  return (
    <div className={`px-3 py-3 flex flex-col justify-between ${className}`} style={{ background: t.light.bg, color: t.light.text }}>
      <span className="text-4xl leading-none" style={{ fontFamily: t.fonts.display, textTransform: t.headingStyle?.textTransform, fontStretch: t.headingStyle?.fontStretch, fontWeight: t.headingStyle?.fontWeight }}>Aa</span>
      <span className="flex gap-1">
        {[t.light.accent, t.light.text, t.dark.bg].map(c => <span key={c} className="w-4 h-4 rounded-full border border-black/10" style={{ background: c }} />)}
      </span>
    </div>
  )
}

function Choice({ selected, onClick, children, className = '' }: { selected: boolean; onClick: () => void; children: ReactNode; className?: string }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={selected}
      className={`relative text-left rounded-2xl border-2 transition-colors ${selected ? 'border-brand-400 bg-brand-400/5' : 'border-cream-200 dark:border-white/10 hover:border-dark-800/30 dark:hover:border-white/30 bg-white dark:bg-dark-800'} ${className}`}>
      {selected && <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-brand-400 text-white flex items-center justify-center"><Check size={12} weight="bold" /></span>}
      {children}
    </button>
  )
}

export interface GuideStore {
  name: string
  tagline: string
  description: string | null
  business_category: string | null
  logo_url: string
}

export default function SetupGuide({ store, previewStore, products, initialBusiness, saving, onApply, onClose }: {
  store: GuideStore
  previewStore: StorePageStore
  /** The shop's published products; samples show when there are none. */
  products: Product[] | undefined
  initialBusiness: BusinessType
  saving?: boolean
  onApply: (design: StoreDesign, logo: string, publish: boolean) => void
  onClose: () => void
}) {
  const [step, setStep] = useState(0)
  const [a, setA] = useState<GuideAnswers>(() => defaultAnswers(initialBusiness, store.description?.trim() || ''))
  const [logo, setLogo] = useState(store.logo_url)
  const [logoColor, setLogoColor] = useState<string | null>(null)
  const [uploading, setUploading] = useState<'logo' | 'photos' | null>(null)
  const [showPreview, setShowPreview] = useState(false)
  const logoInput = useRef<HTMLInputElement>(null)
  const photoInput = useRef<HTMLInputElement>(null)

  const business = getBusiness(a.business) ?? initialBusiness
  const set = (patch: Partial<GuideAnswers>) => setA(prev => ({ ...prev, ...patch }))
  const picks = useMemo(() => rankTemplates(business, a.feel, a.sell, 4), [business, a.feel, a.sell])
  const design = useMemo(() => buildGuidedDesign(a), [a])
  const previewProducts = products?.length ? products : sampleProducts(a.template, business.samples)

  const pickBusiness = (b: BusinessType) => {
    const fresh = defaultAnswers(b, a.about)
    setA(prev => ({ ...fresh, about: prev.about, photos: prev.photos, accent: prev.accent, background: prev.background, feel: prev.feel,
      template: rankTemplates(b, prev.feel, fresh.sell, 1)[0] }))
  }
  const pickSell = (sell: SellMode) => set({ sell, template: rankTemplates(business, a.feel, sell, 1)[0] })
  const pickFeel = (feel: GuideAnswers['feel']) => set({ feel, template: rankTemplates(business, feel, a.sell, 1)[0] })
  const toggleSection = (id: GuideSection) => set({ sections: a.sections.includes(id) ? a.sections.filter(x => x !== id) : [...a.sections, id] })

  const uploadPhotos = async (files: FileList | null) => {
    if (!files?.length) return
    setUploading('photos')
    const urls: string[] = []
    try {
      for (const f of Array.from(files).slice(0, 12)) urls.push(await uploadStoreImage(f, 'shop-design'))
    } catch (err) {
      toast.error(`Couldn’t upload a picture: ${err instanceof Error ? err.message : 'please try again'}`)
    }
    setUploading(null)
    if (photoInput.current) photoInput.current.value = ''
    if (!urls.length) return
    setA(prev => {
      const photos = [...prev.photos, ...urls]
      // Enough pictures for a gallery: switch it on so none go unused.
      const sections = photos.length >= 4 && !prev.sections.includes('gallery') ? [...prev.sections, 'gallery' as const] : prev.sections
      return { ...prev, photos, sections }
    })
  }

  const uploadLogo = async (file: File | undefined) => {
    if (!file) return
    setUploading('logo')
    const [color, url] = await Promise.all([
      mainColor(file),
      uploadStoreImage(file, 'logos').catch(err => { toast.error(`Couldn’t upload your logo: ${err instanceof Error ? err.message : 'please try again'}`); return null }),
    ])
    setUploading(null)
    if (logoInput.current) logoInput.current.value = ''
    if (!url) return
    setLogo(url)
    setLogoColor(color)
    if (color && !a.accent) set({ accent: color })
  }

  const plan = photoPlan(a)
  const slotOf = (src: string) =>
    src === plan.hero ? 'Welcome photo' : src === plan.about ? 'Story photo' : src === plan.banner ? 'Banner' : plan.gallery.includes(src) ? 'Gallery' : 'Not used'

  const last = STEPS.length - 1
  const next = () => setStep(s => Math.min(last, s + 1))
  const back = () => (step === 0 ? onClose() : setStep(s => s - 1))
  const selectedTemplate = getTemplate(a.template)

  const preview = (
    <PreviewFrame title="Your shop" className="w-full h-full block border-0">
      <StoreView design={design} store={{ ...previewStore, logo_url: logo || null }} products={previewProducts} preview forceMode="light" />
    </PreviewFrame>
  )

  return (
    <div className="fixed inset-0 z-[60] bg-cream-50 dark:bg-dark-900 text-dark-800 dark:text-white flex flex-col" role="dialog" aria-modal="true" aria-label="Set up your shop">
      {/* Top bar with progress */}
      <header className="flex-shrink-0 border-b border-cream-200 dark:border-white/10 bg-white/90 dark:bg-dark-800/90 backdrop-blur">
        <div className="h-14 px-3 sm:px-5 flex items-center gap-3">
          <button type="button" onClick={onClose} aria-label="Close the guide" className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-cream-100 dark:hover:bg-white/5"><X size={20} weight="bold" /></button>
          <div className="min-w-0 flex-1">
            <p className="font-display font-bold text-base leading-tight truncate">Set up your shop</p>
            <p className="text-xs text-dark-800/55 dark:text-white/50">Step {step + 1} of {STEPS.length} · {STEPS[step]}</p>
          </div>
          <button type="button" onClick={() => setShowPreview(true)} className="lg:hidden h-10 px-3 rounded-xl border border-cream-200 dark:border-white/15 text-sm font-medium inline-flex items-center gap-1.5">
            <Eye size={16} /> Preview
          </button>
        </div>
        <div className="h-1 bg-cream-100 dark:bg-white/5"><div className="h-full bg-brand-400 transition-all" style={{ width: `${((step + 1) / STEPS.length) * 100}%` }} /></div>
      </header>

      <div className="flex-1 min-h-0 lg:flex">
        {/* Questions */}
        <div className="h-full overflow-y-auto lg:w-[520px] lg:flex-shrink-0 lg:border-r border-cream-200 dark:border-white/10">
          <div className="p-4 sm:p-6 pb-32 max-w-xl mx-auto">
            {step === 0 && (
              <>
                <h2 className="font-display text-2xl font-bold">What do you sell?</h2>
                <p className="mt-1 text-sm text-dark-800/60 dark:text-white/55">We’ll pick designs, wording and sections that suit it. You can change everything later.</p>
                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  {BUSINESS_TYPES.map(b => {
                    const Icon = ICONS[b.id] ?? Storefront
                    return (
                      <Choice key={b.id} selected={a.business === b.id} onClick={() => pickBusiness(b)} className="p-3">
                        <Icon size={24} weight="duotone" className="text-brand-500 dark:text-brand-400" />
                        <span className="mt-2 block text-sm font-semibold pr-5">{b.label}</span>
                        <span className="block text-xs text-dark-800/55 dark:text-white/50 line-clamp-2">{b.examples}</span>
                      </Choice>
                    )
                  })}
                </div>
              </>
            )}

            {step === 1 && (
              <>
                <h2 className="font-display text-2xl font-bold">How do customers buy from you?</h2>
                <p className="mt-1 text-sm text-dark-800/60 dark:text-white/55">Every order still comes to your WhatsApp.</p>
                <div className="mt-5 space-y-2.5">
                  {SELL_MODES.map(({ id, label, hint, Icon }) => (
                    <Choice key={id} selected={a.sell === id} onClick={() => pickSell(id)} className="w-full p-4 flex gap-3.5 items-start">
                      <Icon size={26} weight="duotone" className="text-brand-500 dark:text-brand-400 flex-shrink-0" />
                      <span className="pr-6">
                        <span className="block font-semibold">{label}</span>
                        <span className="block text-sm text-dark-800/60 dark:text-white/55">{hint}</span>
                      </span>
                    </Choice>
                  ))}
                </div>
              </>
            )}

            {step === 2 && (
              <>
                <h2 className="font-display text-2xl font-bold">What feel do you want?</h2>
                <p className="mt-1 text-sm text-dark-800/60 dark:text-white/55">Pick a mood and we’ll show the designs that match it.</p>
                <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {FEELS.map(f => (
                    <Choice key={f.id} selected={a.feel === f.id} onClick={() => pickFeel(a.feel === f.id ? null : f.id)} className="p-3">
                      <span className="flex -space-x-1.5">{f.swatch.map(c => <span key={c} className="w-6 h-6 rounded-full border-2 border-white dark:border-dark-800 ring-1 ring-black/10" style={{ background: c }} />)}</span>
                      <span className="mt-2 block text-sm font-semibold pr-4">{f.label}</span>
                      <span className="block text-xs text-dark-800/55 dark:text-white/50">{f.hint}</span>
                    </Choice>
                  ))}
                </div>
                <h3 className="mt-7 font-semibold">Designs for {business.label.toLowerCase()}</h3>
                <div className="mt-3 grid grid-cols-2 gap-2.5">
                  {picks.map((id, i) => {
                    const t = getTemplate(id)
                    return (
                      <Choice key={id} selected={a.template === id} onClick={() => set({ template: id })} className="overflow-hidden">
                        <TemplateThumb t={t} />
                        <span className="block px-3 py-2">
                          <span className="block text-sm font-semibold">{t.name}{i === 0 && <span className="ml-1.5 text-[11px] font-semibold text-brand-500 dark:text-brand-400">Best match</span>}</span>
                          <span className="block text-xs text-dark-800/55 dark:text-white/50 truncate">{t.bestFor}</span>
                        </span>
                      </Choice>
                    )
                  })}
                </div>
                <p className="mt-3 text-sm text-dark-800/65 dark:text-white/60">{selectedTemplate.description}</p>
              </>
            )}

            {step === 3 && (
              <>
                <h2 className="font-display text-2xl font-bold">What should your page show?</h2>
                <p className="mt-1 text-sm text-dark-800/60 dark:text-white/55">Your welcome banner, products and WhatsApp button are always there. Tick anything else you want.</p>
                <label className="block mt-5">
                  <span className="block text-sm font-semibold mb-1">Your big welcome line</span>
                  <input className={input} value={a.headline} maxLength={70} onChange={e => set({ headline: e.target.value })} placeholder={business.copy.headline} />
                </label>
                <div className="mt-5 space-y-2">
                  {SECTION_CHOICES.map(c => {
                    const on = a.sections.includes(c.id)
                    return (
                      <div key={c.id} className={`rounded-2xl border bg-white dark:bg-dark-800 ${on ? 'border-brand-400/60' : 'border-cream-200 dark:border-white/10'}`}>
                        <label className="flex items-center gap-3 p-3.5 cursor-pointer">
                          <input type="checkbox" checked={on} onChange={() => toggleSection(c.id)} className="w-5 h-5 accent-brand-400 flex-shrink-0" />
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold">{c.label}</span>
                            <span className="block text-xs text-dark-800/55 dark:text-white/50">{c.hint}</span>
                          </span>
                        </label>
                        {on && c.id === 'notice' && (
                          <div className="px-3.5 pb-3.5"><input className={input} value={a.notice} maxLength={90} onChange={e => set({ notice: e.target.value })} placeholder={business.copy.notice} /></div>
                        )}
                        {on && c.id === 'about' && (
                          <div className="px-3.5 pb-3.5">
                            <textarea className={`${input} min-h-[96px]`} value={a.about} onChange={e => set({ about: e.target.value })} placeholder={business.copy.aboutPlaceholder} />
                            {!a.about.trim() && <p className="mt-1 text-xs text-dark-800/55 dark:text-white/50">Write a line or two, or the story stays hidden.</p>}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </>
            )}

            {step === 4 && (
              <>
                <h2 className="font-display text-2xl font-bold">Add your pictures</h2>
                <p className="mt-1 text-sm text-dark-800/60 dark:text-white/55">Add as many as you like. We put each one in place: the first becomes your welcome photo, the next go to your story, banner and gallery.</p>

                <div className="mt-5 rounded-2xl border border-cream-200 dark:border-white/10 bg-white dark:bg-dark-800 p-4 flex items-center gap-4">
                  <div className="w-16 h-16 rounded-full overflow-hidden bg-cream-100 dark:bg-white/5 flex items-center justify-center flex-shrink-0">
                    {logo ? <img src={logo} alt="Your logo" className="w-full h-full object-cover" /> : <Storefront size={24} className="text-dark-800/40 dark:text-white/40" />}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">Logo</p>
                    <p className="text-xs text-dark-800/55 dark:text-white/50">We’ll take your shop’s colour from it.</p>
                  </div>
                  <input ref={logoInput} type="file" accept="image/*" className="hidden" onChange={e => uploadLogo(e.target.files?.[0])} />
                  <button type="button" disabled={!!uploading} onClick={() => logoInput.current?.click()} className="h-10 px-3 rounded-xl border border-cream-200 dark:border-white/15 text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-50">
                    {uploading === 'logo' ? <CircleNotch size={16} className="animate-spin" /> : <UploadSimple size={16} />} {logo ? 'Change' : 'Add'}
                  </button>
                </div>

                <input ref={photoInput} type="file" accept="image/*" multiple className="hidden" onChange={e => uploadPhotos(e.target.files)} />
                <button type="button" disabled={!!uploading} onClick={() => photoInput.current?.click()}
                  className="mt-3 w-full rounded-2xl border-2 border-dashed border-dark-800/20 dark:border-white/20 p-6 flex flex-col items-center gap-2 hover:border-brand-400 disabled:opacity-60">
                  {uploading === 'photos' ? <CircleNotch size={28} className="animate-spin text-brand-400" /> : <ImageIcon size={28} className="text-brand-500 dark:text-brand-400" />}
                  <span className="font-semibold">{uploading === 'photos' ? 'Uploading…' : a.photos.length ? 'Add more photos' : 'Choose photos'}</span>
                  <span className="text-xs text-dark-800/55 dark:text-white/50">Your products, your shop, your work. Clear and bright is best.</span>
                </button>

                {a.photos.length > 0 ? (
                  <>
                    <div className="mt-4 grid grid-cols-3 gap-2">
                      {a.photos.map((src, i) => (
                        <div key={src} className="relative rounded-xl overflow-hidden border border-cream-200 dark:border-white/10 bg-white dark:bg-dark-800">
                          <img src={src} alt={`Photo ${i + 1}`} className="w-full aspect-square object-cover" />
                          <span className={`absolute left-1.5 top-1.5 text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${slotOf(src) === 'Not used' ? 'bg-black/50 text-white/80' : 'bg-white/90 text-dark-800'}`}>{slotOf(src)}</span>
                          <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => set({ photos: a.photos.filter(x => x !== src) })}
                            className="absolute right-1.5 top-1.5 w-7 h-7 rounded-full bg-black/55 text-white flex items-center justify-center"><X size={13} weight="bold" /></button>
                          {i > 0 && (
                            <button type="button" onClick={() => set({ photos: [src, ...a.photos.filter(x => x !== src)] })}
                              className="w-full h-8 text-xs font-semibold hover:bg-cream-100 dark:hover:bg-white/5">Make welcome photo</button>
                          )}
                        </div>
                      ))}
                    </div>
                    {a.photos.some(src => slotOf(src) === 'Not used') && (
                      <button type="button" onClick={() => set({ sections: [...a.sections, 'gallery'] })} className="mt-3 text-sm font-semibold text-brand-500 dark:text-brand-400">
                        Show the extra photos in a gallery
                      </button>
                    )}
                  </>
                ) : (
                  <p className="mt-4 text-sm text-dark-800/60 dark:text-white/55">No pictures yet? Skip this. The design’s own photos stay until you add yours.</p>
                )}
              </>
            )}

            {step === 5 && (
              <>
                <h2 className="font-display text-2xl font-bold">Pick your colours</h2>
                <p className="mt-1 text-sm text-dark-800/60 dark:text-white/55">Buttons and highlights use the main colour. Text changes to stay readable on any background.</p>
                <div className="mt-5 grid grid-cols-2 gap-2.5">
                  <Choice selected={!a.accent && !a.background} onClick={() => set({ accent: '', background: '' })} className="p-3">
                    <span className="flex gap-1">{[selectedTemplate.light.accent, selectedTemplate.light.bg].map(c => <span key={c} className="w-7 h-7 rounded-full border border-black/10" style={{ background: c }} />)}</span>
                    <span className="mt-2 block text-sm font-semibold">{selectedTemplate.name}’s own</span>
                  </Choice>
                  {logoColor && (
                    <Choice selected={a.accent === logoColor && !a.background} onClick={() => set({ accent: logoColor, background: '' })} className="p-3">
                      <span className="flex gap-1 items-center">
                        <span className="w-7 h-7 rounded-full border border-black/10" style={{ background: logoColor }} />
                        {logo && <img src={logo} alt="" className="w-7 h-7 rounded-full object-cover" />}
                      </span>
                      <span className="mt-2 block text-sm font-semibold">From your logo</span>
                    </Choice>
                  )}
                  {COLOR_THEMES.map(th => (
                    <Choice key={th.name} selected={a.accent === th.accent && a.background === th.background} onClick={() => set({ accent: th.accent, background: th.background })} className="p-3">
                      <span className="flex items-center h-7 w-14 rounded-full border border-black/10 overflow-hidden" style={{ background: th.background }}>
                        <span className="ml-auto mr-1 w-5 h-5 rounded-full" style={{ background: th.accent }} />
                      </span>
                      <span className="mt-2 block text-sm font-semibold">{th.name}</span>
                    </Choice>
                  ))}
                </div>
                <label className="mt-4 inline-flex items-center gap-2 text-sm font-medium cursor-pointer relative">
                  <span className="w-7 h-7 rounded-full border border-dashed border-dark-800/40 dark:border-white/40" style={{ background: a.accent || undefined }} /> Any other colour
                  <input type="color" value={a.accent || selectedTemplate.light.accent} onChange={e => set({ accent: e.target.value.toUpperCase() })} className="absolute inset-0 opacity-0 cursor-pointer" aria-label="Pick any main colour" />
                </label>
              </>
            )}

            {step === last && (
              <>
                <h2 className="font-display text-2xl font-bold">Your shop is ready</h2>
                <p className="mt-1 text-sm text-dark-800/60 dark:text-white/55">
                  Publish it now, or open the editor to change any word, photo or colour. Tap any part of the preview there to edit it.
                </p>
                <ul className="mt-5 space-y-2 text-sm">
                  {[
                    `${selectedTemplate.name} design for ${business.label.toLowerCase()}`,
                    `${design.sections.length} sections, in an order that suits ${a.sell === 'book' ? 'bookings' : 'orders'}`,
                    a.photos.length ? `${a.photos.length} of your photo${a.photos.length > 1 ? 's' : ''} in place` : 'Sample photos until you add yours',
                    logo ? 'Your logo in the header' : 'No logo yet: you can add one later',
                  ].map(line => (
                    <li key={line} className="flex items-start gap-2"><Check size={16} weight="bold" className="text-brand-500 mt-0.5 flex-shrink-0" /> {line}</li>
                  ))}
                </ul>
                {!products?.length && (
                  <p className="mt-4 rounded-xl bg-cream-100 dark:bg-white/5 p-3 text-sm text-dark-800/70 dark:text-white/65">
                    The products in the preview are samples so you can see the look. Customers only see the products you add.
                  </p>
                )}
                <div className="lg:hidden mt-5 h-[70dvh] rounded-[2rem] border-[6px] border-dark-800 overflow-hidden bg-white">{preview}</div>
              </>
            )}
          </div>
        </div>

        {/* Live preview (computer) */}
        <div className="hidden lg:flex flex-1 min-w-0 items-center justify-center p-6">
          <div className="w-full max-w-[400px] h-full max-h-[860px] rounded-[2.25rem] border-[6px] border-dark-800 dark:border-dark-700 overflow-hidden shadow-xl bg-white">{preview}</div>
        </div>
      </div>

      {/* Bottom actions */}
      <footer className="flex-shrink-0 border-t border-cream-200 dark:border-white/10 bg-white/95 dark:bg-dark-800/95 backdrop-blur px-3 sm:px-5 py-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div className="max-w-xl lg:max-w-none lg:w-[520px] lg:px-1 mx-auto lg:mx-0 flex items-center gap-2">
          <button type="button" onClick={back} className="h-12 px-4 rounded-xl border border-cream-200 dark:border-white/15 text-sm font-medium inline-flex items-center gap-1.5">
            <ArrowLeft size={16} /> {step === 0 ? 'Cancel' : 'Back'}
          </button>
          {step < last ? (
            <button type="button" onClick={next} disabled={!!uploading} className="flex-1 h-12 rounded-xl bg-brand-400 hover:bg-brand-500 text-white font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50">
              {step === 4 && !a.photos.length ? 'Skip for now' : 'Next'} <ArrowRight size={16} weight="bold" />
            </button>
          ) : (
            <>
              <button type="button" onClick={() => onApply(design, logo, false)} disabled={saving} className="flex-1 h-12 rounded-xl border border-dark-800/25 dark:border-white/25 text-sm font-semibold disabled:opacity-50">Fine-tune first</button>
              <button type="button" onClick={() => onApply(design, logo, true)} disabled={saving} className="flex-1 h-12 rounded-xl bg-brand-400 hover:bg-brand-500 text-white font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-50">
                {saving ? <CircleNotch size={16} className="animate-spin" /> : <Check size={16} weight="bold" />} Publish
              </button>
            </>
          )}
        </div>
      </footer>

      {/* Phone: full-screen preview */}
      {showPreview && (
        <div className="lg:hidden fixed inset-0 z-[70] bg-dark-900/95 flex flex-col p-3">
          <div className="flex justify-end pb-2">
            <button type="button" onClick={() => setShowPreview(false)} className="h-10 px-4 rounded-xl bg-white text-dark-800 text-sm font-semibold inline-flex items-center gap-1.5"><X size={15} weight="bold" /> Close preview</button>
          </div>
          <div className="flex-1 min-h-0 rounded-[1.75rem] overflow-hidden bg-white">{preview}</div>
        </div>
      )}
    </div>
  )
}

