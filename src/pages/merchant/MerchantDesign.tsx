/**
 * "Design your shop": pick a template, set colours, fonts and glass effects, and
 * arrange the page's sections, with a live phone preview. Saves to stores.design.
 */
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, Navigate, useSearchParams } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  CaretLeft, ArrowSquareOut, ArrowUp, ArrowDown, Eye, EyeSlash, CaretDown, Trash, Plus, Check, Sun, Moon, CircleNotch, Info, DeviceMobile, Desktop,
  MagicWand, ArrowCounterClockwise, ArrowClockwise, Copy, WarningCircle,
} from '@phosphor-icons/react'
import { supabase } from '../../lib/supabase'
import { useMerchantScope } from '../../hooks/useMerchantScope'
import ManagingBanner from '../../components/admin/ManagingBanner'
import StoreView from '../../storefront/StoreView'
import PreviewFrame from '../../storefront/PreviewFrame'
import { sampleProductRows, sampleProducts, type SampleKind } from '../../storefront/samples'
import { GalleryField, PhotoField } from './DesignPhotos'
import SetupGuide, { TemplateThumb } from './SetupGuide'
import {
  TEMPLATES, FONT_CHOICES, BODY_FONT_CHOICES, DEFAULT_OPTIONS, NO_IMAGE, REPEATABLE, PHOTO_SHAPES, paletteFor, sectionImage, type DesignOptions, type PhotoShape, SECTION_INFO, designForTemplate, ensureTemplateFonts, getTemplate, newSectionId,
  normalizeDesign, suggestTemplate, type Section, type SectionProps, type SectionType, type StoreDesign, type TemplateId,
} from '../../storefront/design'
import { COLOR_THEMES, FONT_PAIRS, PAGE_LAYOUTS, applyLayout, businessFromCategory, getBusiness, sectionFor, samplesFor } from '../../storefront/presets'
import { findSampleText, isDefaultTagline } from '../../storefront/sampleText'
import type { Product } from '../../types'

const ACCENT_PRESETS = ['#E8601C', '#B83A1E', '#8E6B38', '#D3263A', '#B4507A', '#2459D8', '#0F8A6A', '#6B4BC8']

const field = 'w-full rounded-xl border border-cream-200 dark:border-white/10 bg-white dark:bg-dark-900 px-3 py-2.5 text-sm text-dark-800 dark:text-white placeholder:text-dark-800/40 dark:placeholder:text-white/35 outline-none focus:border-brand-400'
const labelCls = 'block text-xs font-medium text-dark-800/70 dark:text-white/65 mb-1'

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className={labelCls}>{label}</span>{children}</label>
}

function SectionFields({ section, storeName, tagline, heroImages, templatePhoto, samples, noHeroButton, onChange }: {
  section: Section; storeName: string; tagline: string | null; heroImages: string[]; templatePhoto?: string; samples: SampleKind; noHeroButton?: boolean
  onChange: (p: SectionProps) => void
}) {
  const p = section.props
  const set = (patch: Partial<SectionProps>) => onChange({ ...p, ...patch })
  switch (section.type) {
    case 'hero':
      return (
        <div className="space-y-3">
          <Field label="Headline"><textarea rows={2} className={field} value={p.headline || ''} placeholder={storeName} onChange={e => set({ headline: e.target.value })} /></Field>
          <Field label="Line under the headline"><input className={field} value={p.subtext ?? ''} placeholder={tagline || 'What you sell, in one line'} onChange={e => set({ subtext: e.target.value })} /></Field>
          {!noHeroButton && <Field label="Button text (leave empty for no button)"><input className={field} value={p.buttonLabel || ''} onChange={e => set({ buttonLabel: e.target.value })} /></Field>}
          <PhotoField label="Main photo" hint="A tall, clear picture works best." samples={samples}
            shown={sectionImage(p.image, heroImages[0] || templatePhoto)}
            onChange={image => set({ image })} onRemove={() => set({ image: NO_IMAGE })} />
        </div>
      )
    case 'notice':
      return <Field label="Notice"><input className={field} value={p.text || ''} onChange={e => set({ text: e.target.value })} /></Field>
    case 'featured':
      return (
        <div className="space-y-2">
          <Field label="Title"><input className={field} value={p.title || ''} onChange={e => set({ title: e.target.value })} /></Field>
          <p className="text-xs text-dark-800/55 dark:text-white/50">Shows products you marked as featured.</p>
        </div>
      )
    case 'catalog':
      return (
        <div className="space-y-3">
          <Field label="Title"><input className={field} value={p.title || ''} onChange={e => set({ title: e.target.value })} /></Field>
          <label className="flex items-center gap-2 text-sm text-dark-800 dark:text-white">
            <input type="checkbox" checked={!!p.showSearch} onChange={e => set({ showSearch: e.target.checked })} className="accent-brand-400 w-4 h-4" />
            Show a search box
          </label>
          <a href="/admin/products" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-500 dark:text-brand-400">
            Change product names, prices and pictures <ArrowSquareOut size={14} />
          </a>
        </div>
      )
    case 'about':
      return (
        <div className="space-y-3">
          <Field label="Title"><input className={field} value={p.title || ''} onChange={e => set({ title: e.target.value })} /></Field>
          <Field label="Your story"><textarea className={`${field} min-h-[110px]`} value={p.text || ''} onChange={e => set({ text: e.target.value })} /></Field>
          <PhotoField label="Photo" samples={samples} shown={sectionImage(p.image, heroImages[1])}
            onChange={image => set({ image })} onRemove={() => set({ image: NO_IMAGE })} />
        </div>
      )
    case 'banner':
      return (
        <div className="space-y-3">
          <PhotoField label="Picture" samples={samples} shown={sectionImage(p.image)} onChange={image => set({ image })} onRemove={() => set({ image: undefined })} />
          <Field label="Title"><textarea rows={2} className={field} value={p.title || ''} onChange={e => set({ title: e.target.value })} /></Field>
          <Field label="Text"><input className={field} value={p.text || ''} onChange={e => set({ text: e.target.value })} /></Field>
          <Field label="Button text (leave empty for no button)"><input className={field} value={p.buttonLabel || ''} onChange={e => set({ buttonLabel: e.target.value })} /></Field>
        </div>
      )
    case 'gallery':
      return (
        <div className="space-y-3">
          <Field label="Title"><input className={field} value={p.title || ''} onChange={e => set({ title: e.target.value })} /></Field>
          <GalleryField images={p.images || []} samples={samples} onChange={images => set({ images })} />
        </div>
      )
    case 'hours':
      return (
        <div className="space-y-3">
          <Field label="Title"><input className={field} value={p.title || ''} onChange={e => set({ title: e.target.value })} /></Field>
          <Field label="Location (optional)"><input className={field} value={p.location || ''} placeholder="e.g. Shop 12, Ayeduase Road, Kumasi" onChange={e => set({ location: e.target.value })} /></Field>
          <p className="text-xs text-dark-800/55 dark:text-white/50">Opening hours, delivery fee and minimum order come from your store settings.</p>
        </div>
      )
    case 'faq': {
      const items = p.items || []
      const setItem = (i: number, patch: Partial<{ q: string; a: string }>) =>
        set({ items: items.map((it, j) => (j === i ? { ...it, ...patch } : it)) })
      return (
        <div className="space-y-3">
          <Field label="Title"><input className={field} value={p.title || ''} onChange={e => set({ title: e.target.value })} /></Field>
          {items.map((it, i) => (
            <div key={i} className="rounded-xl border border-cream-200 dark:border-white/10 p-3 space-y-2">
              <input className={field} value={it.q} placeholder="Question" onChange={e => setItem(i, { q: e.target.value })} />
              <textarea className={`${field} min-h-[70px]`} value={it.a} placeholder="Answer" onChange={e => setItem(i, { a: e.target.value })} />
              <button type="button" onClick={() => set({ items: items.filter((_, j) => j !== i) })} className="text-xs font-medium text-red-600 dark:text-red-400">Remove question</button>
            </div>
          ))}
          <button type="button" onClick={() => set({ items: [...items, { q: '', a: '' }] })} className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-500 dark:text-brand-400">
            <Plus size={14} weight="bold" /> Add a question
          </button>
        </div>
      )
    }
    case 'contact':
      return (
        <div className="space-y-3">
          <Field label="Title"><input className={field} value={p.title || ''} onChange={e => set({ title: e.target.value })} /></Field>
          <Field label="Text"><input className={field} value={p.text || ''} onChange={e => set({ text: e.target.value })} /></Field>
          <Field label="Button text"><input className={field} value={p.buttonLabel || ''} onChange={e => set({ buttonLabel: e.target.value })} /></Field>
        </div>
      )
  }
}

function Toggle({ label, hint, checked, onChange }: { label: string; hint?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="flex items-center gap-3 min-h-[44px] cursor-pointer">
      <span className="flex-1">
        <span className="block text-sm font-medium">{label}</span>
        {hint && <span className="block text-xs text-dark-800/55 dark:text-white/50">{hint}</span>}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={e => onChange(e.target.checked)} className="peer sr-only" />
      <span aria-hidden="true" className="relative w-11 h-6 rounded-full bg-cream-300 dark:bg-white/20 transition-colors peer-checked:bg-brand-400 peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-brand-400 after:absolute after:top-0.5 after:left-0.5 after:w-5 after:h-5 after:rounded-full after:bg-white after:shadow after:transition-transform peer-checked:after:translate-x-5" />
    </label>
  )
}

function Slider({ label, value, max, unit, disabled, onChange }: { label: string; value: number; max: number; unit: string; disabled?: boolean; onChange: (v: number) => void }) {
  return (
    <label className={`block py-1.5 ${disabled ? 'opacity-40' : ''}`}>
      <span className="flex justify-between text-sm font-medium"><span>{label}</span><span className="text-dark-800/55 dark:text-white/50">{value}{unit}</span></span>
      <input type="range" min={0} max={max} value={value} disabled={disabled} onChange={e => onChange(Number(e.target.value))} className="w-full h-8 accent-brand-400" />
    </label>
  )
}

export default function MerchantDesign() {
  const scope = useMerchantScope()
  const qc = useQueryClient()

  const { data: store, isLoading } = useQuery({
    queryKey: ['design-store', scope.key],
    queryFn: async () => {
      const { data, error } = await scope.scope(supabase.from('stores').select('*')).maybeSingle()
      if (error) throw error
      return data
    },
    enabled: !!scope.key,
  })

  const { data: products } = useQuery<Product[]>({
    queryKey: ['store-products', store?.id],
    queryFn: async () => {
      const { data, error } = await supabase.from('products').select('*').eq('store_id', store!.id).eq('is_published', true).order('created_at', { ascending: false })
      if (error) throw error
      return data || []
    },
    enabled: !!store?.id,
  })

  const { data: productCount } = useQuery<number>({
    queryKey: ['design-product-count', store?.id],
    queryFn: async () => {
      const { count, error } = await supabase.from('products').select('id', { count: 'exact', head: true }).eq('store_id', store!.id)
      if (error) throw error
      return count ?? 0
    },
    enabled: !!store?.id,
  })

  const [info, setInfo] = useState<{ name: string; tagline: string; logo_url: string } | null>(null)
  const [savedInfo, setSavedInfo] = useState('')
  const [addingSamples, setAddingSamples] = useState(false)
  const [draft, setDraft] = useState<StoreDesign | null>(null)
  const [savedJson, setSavedJson] = useState('')
  const [sectionsTouched, setSectionsTouched] = useState(false)
  const [open, setOpen] = useState<string | null>(null)
  const [previewMode, setPreviewMode] = useState<'light' | 'dark'>('light')
  const [device, setDevice] = useState<'phone' | 'desktop'>('phone')
  const [mobileTab, setMobileTab] = useState<'edit' | 'preview'>('edit')
  const [saving, setSaving] = useState(false)
  const [isNew, setIsNew] = useState(false)
  const [pickedGroup, setPickedGroup] = useState<'glass' | 'classic' | null>(null)
  const [guideOpen, setGuideOpen] = useState(false)
  const [params, setParams] = useSearchParams()

  // Start from the saved design, or a template suggested by the business type
  useEffect(() => {
    if (!store || draft) return
    const saved = normalizeDesign(store.design)
    const initial = saved ?? { ...designForTemplate(suggestTemplate(store.business_category)), business: businessFromCategory(store.business_category).id }
    setDraft(initial)
    setIsNew(!saved)
    // New shops start with the setup guide; anyone can reopen it later.
    if (params.get('guide') || (!saved && !sessionStorage.getItem(`guide-closed-${store.id}`))) setGuideOpen(true)
    setSavedJson(saved ? JSON.stringify(saved) : '')
    const details = { name: store.name || '', tagline: store.tagline || '', logo_url: store.logo_url || '' }
    setInfo(details)
    setSavedInfo(JSON.stringify(details))
  }, [store, draft, params])

  // Load every template's fonts so the picker shows each one's real type
  useEffect(() => { TEMPLATES.forEach(ensureTemplateFonts) }, [])

  const infoDirty = !!info && JSON.stringify(info) !== savedInfo
  const dirty = (!!draft && JSON.stringify(draft) !== savedJson) || infoDirty

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault() }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const template = getTemplate(draft?.template)
  const group = pickedGroup ?? (template.family === 'glass' ? 'glass' : 'classic')
  const options = draft?.options ?? DEFAULT_OPTIONS
  const setOption = (patch: Partial<DesignOptions>) => setDraft(d => d && { ...d, options: { ...(d.options ?? DEFAULT_OPTIONS), ...patch } })
  const presentTypes = useMemo(() => new Set(draft?.sections.map(s => s.type)), [draft])

  // ── Undo / redo: snapshots of the design and shop details, a pause apart ──
  const hist = useRef({ past: [] as string[], future: [] as string[], committed: '', timer: 0, applying: false })
  const [, bump] = useState(0)
  const snapshot = draft && info ? JSON.stringify({ draft, info }) : ''
  useEffect(() => {
    const h = hist.current
    if (!snapshot) return
    if (!h.committed || h.applying) { h.committed = snapshot; h.applying = false; return }
    if (snapshot === h.committed) return
    h.timer = window.setTimeout(() => {
      h.past.push(h.committed)
      if (h.past.length > 60) h.past.shift()
      h.future = []
      h.committed = snapshot
      bump(n => n + 1)
    }, 450)
    return () => window.clearTimeout(h.timer)
  }, [snapshot])
  const restore = (json: string) => {
    const v = JSON.parse(json) as { draft: StoreDesign; info: NonNullable<typeof info> }
    hist.current.applying = true
    setDraft(v.draft)
    setInfo(v.info)
    setSectionsTouched(true)
  }
  const pending = !!snapshot && snapshot !== hist.current.committed
  const canUndo = hist.current.past.length > 0 || pending
  const canRedo = hist.current.future.length > 0 && !pending
  const undo = () => {
    const h = hist.current
    window.clearTimeout(h.timer)
    if (pending) { h.past.push(h.committed); h.committed = snapshot }
    const prev = h.past.pop()
    if (!prev) return
    h.future.push(h.committed)
    h.committed = prev
    restore(prev)
  }
  const redo = () => {
    const h = hist.current
    const nextSnap = h.future.pop()
    if (!nextSnap || pending) return
    h.past.push(h.committed)
    h.committed = nextSnap
    restore(nextSnap)
  }
  const keys = useRef({ undo, redo, off: false })
  keys.current = { undo, redo, off: guideOpen }
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (keys.current.off || !(e.ctrlKey || e.metaKey) || (e.key.toLowerCase() !== 'z' && e.key.toLowerCase() !== 'y')) return
      const el = e.target as HTMLElement
      if (el.closest('input, textarea, select, [contenteditable]')) return
      e.preventDefault()
      if (e.key.toLowerCase() === 'y' || e.shiftKey) keys.current.redo(); else keys.current.undo()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const sampleHits = useMemo(() => findSampleText(draft), [draft])
  if (scope.adminWithoutStore) return <Navigate to="/admin/approvals" replace />

  if (isLoading || !draft || !store || !info) {
    return (
      <div className="min-h-dvh flex items-center justify-center bg-cream-50 dark:bg-dark-900">
        <CircleNotch size={28} className="animate-spin text-brand-400" />
      </div>
    )
  }

  const updateSections = (fn: (s: Section[]) => Section[]) => {
    setSectionsTouched(true)
    setDraft(d => (d ? { ...d, sections: fn(d.sections) } : d))
  }

  const chooseTemplate = (id: TemplateId) => {
    setDraft(d => {
      if (!d) return d
      // Untouched sections follow the template's suggested layout; edited ones are kept.
      return sectionsTouched ? { ...d, template: id } : { ...d, template: id, sections: getTemplate(id).defaultSections() }
    })
  }

  const move = (i: number, dir: -1 | 1) => updateSections(list => {
    const j = i + dir
    if (j < 0 || j >= list.length) return list
    const next = [...list]
    ;[next[i], next[j]] = [next[j], next[i]]
    return next
  })

  const addSection = (type: SectionType) => {
    const sec = sectionFor(type, draft)
    // Add before the WhatsApp button, which reads best at the end.
    updateSections(list => {
      const end = list.findIndex(x => x.type === 'contact')
      return end < 0 ? [...list, sec] : [...list.slice(0, end), sec, ...list.slice(end)]
    })
    setOpen(sec.id)
    setTimeout(() => document.getElementById(`edit-${sec.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }), 60)
  }

  const duplicate = (sec: Section) => {
    const copy: Section = { ...sec, id: newSectionId(sec.type), props: JSON.parse(JSON.stringify(sec.props)) }
    updateSections(list => { const i = list.findIndex(x => x.id === sec.id); return [...list.slice(0, i + 1), copy, ...list.slice(i + 1)] })
    setOpen(copy.id)
  }

  // Template sample text still on the page (and the old default tagline).
  const taglineIsDefault = isDefaultTagline(info?.tagline)
  const editSection = (id: string) => {
    setOpen(id)
    setMobileTab('edit')
    window.setTimeout(() => document.getElementById(`edit-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50)
  }

  const save = async (next?: { design: StoreDesign; info: NonNullable<typeof info> }) => {
    const design = next?.design ?? draft
    const details0 = next?.info ?? info
    if (!details0.name.trim()) { toast.error('Give your shop a name first.'); return }
    setSaving(true)
    const changed = JSON.stringify(details0) !== savedInfo
    const details = changed ? { name: details0.name.trim(), tagline: details0.tagline.trim() || null, logo_url: details0.logo_url || null } : {}
    const category = getBusiness(design.business)?.category
    const { error } = await supabase.from('stores').update({
      design, ...details, ...(category && category !== store.business_category ? { business_category: category } : {}),
    }).eq('id', store.id)
    setSaving(false)
    if (error) {
      const missingColumn = /design/i.test(error.message) && /column|schema/i.test(error.message)
      toast.error(missingColumn
        ? 'Shop designs aren’t switched on yet. The site admin needs to run the store-design database update.'
        : `Couldn’t save your design: ${error.message}`)
      return
    }
    setSavedJson(JSON.stringify(design))
    setSavedInfo(JSON.stringify(details0))
    setIsNew(false)
    qc.invalidateQueries({ queryKey: ['store', store.slug] })
    qc.invalidateQueries({ queryKey: ['design-store', scope.key] })
    toast.success(next ? 'Your shop is live with its new design.' : 'Design saved. Your shop is updated.', {
      action: { label: 'View shop', onClick: () => window.open(`/s/${store.slug}`, '_blank', 'noopener') },
    })
    const left = findSampleText(design).length + (isDefaultTagline(details0.tagline) ? 1 : 0)
    if (left > 0) {
      toast.warning(`${left} sample ${left === 1 ? 'line is' : 'lines are'} still on your page. Look for “Sample words” at the top of the editor.`, { duration: 8000 })
    }
  }

  const applyGuide = async (design: StoreDesign, logo: string, publish: boolean) => {
    const nextInfo = { ...info, logo_url: logo }
    setDraft(design)
    setInfo(nextInfo)
    setSectionsTouched(true)
    setPickedGroup(null)
    setOpen(null)
    if (params.get('guide')) { params.delete('guide'); setParams(params, { replace: true }) }
    if (publish) await save({ design, info: nextInfo })
    else toast.success('Here’s your shop. Change anything you like, then press Publish.', { duration: 7000 })
    setGuideOpen(false)
    setMobileTab(publish ? 'preview' : 'edit')
  }

  const applyPreset = (patch: Partial<StoreDesign>, opt?: Partial<DesignOptions>) =>
    setDraft(d => d && { ...d, ...patch, options: { ...(d.options ?? DEFAULT_OPTIONS), ...opt } })

  const addSamples = async () => {
    setAddingSamples(true)
    const { error } = await supabase.from('products').insert(sampleProductRows(draft.template, store.id, samples))
    setAddingSamples(false)
    if (error) { toast.error(`Couldn’t add the samples: ${error.message}`); return }
    qc.invalidateQueries({ queryKey: ['design-product-count', store.id] })
    qc.invalidateQueries({ queryKey: ['admin-products'] })
    toast.success('Sample products added as hidden drafts. Put in your own names, prices and pictures, then publish them.', { duration: 10000 })
  }

  /** Tapping something in the preview opens its controls. */
  const editFromPreview = (e: React.MouseEvent) => {
    const el = e.target as Element
    if (el.closest('button, a, input, select, summary')) return
    const id = el.closest('[data-section-id]')?.getAttribute('data-section-id')
    if (!id) return
    setOpen(id)
    setMobileTab('edit')
    setTimeout(() => document.getElementById(`edit-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 60)
  }

  const samples = samplesFor(draft)
  const showingSamples = !!products && products.length === 0
  const previewProducts = showingSamples ? sampleProducts(draft.template, samples) : products

  const previewStore = {
    name: info.name || store.name,
    slug: store.slug,
    logo_url: info.logo_url || null,
    hero_images: store.hero_images || [],
    tagline: info.tagline || null,
    whatsapp_number: store.whatsapp_number,
    social_instagram: store.social_instagram,
    social_tiktok: store.social_tiktok,
    social_facebook: store.social_facebook,
    operating_hours: store.operating_hours,
    delivery_fee: store.delivery_fee,
    minimum_order_amount: store.minimum_order_amount,
  }

  const bgValue = options.background || paletteFor(draft, previewMode).bg
  const accentValue = draft.accent || (previewMode === 'dark' ? template.dark.accent : template.light.accent)

  return (
    <div className="min-h-dvh bg-cream-50 dark:bg-dark-900 text-dark-800 dark:text-white">
      <ManagingBanner />
      {/* Top bar */}
      <header className="sticky top-0 z-40 bg-white/90 dark:bg-dark-800/90 backdrop-blur border-b border-cream-200 dark:border-white/10">
        <div className="h-14 px-3 sm:px-5 flex items-center gap-2">
          <Link to="/merchant" aria-label="Back to your store dashboard" className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-cream-100 dark:hover:bg-white/5">
            <CaretLeft size={20} weight="bold" />
          </Link>
          <div className="min-w-0 flex-1">
            <h1 className="font-display font-bold text-base leading-tight truncate">Design your shop</h1>
            <p className="text-xs text-dark-800/55 dark:text-white/50 truncate">{dirty ? 'Unsaved changes' : isNew ? 'Not published yet' : 'All changes saved'}</p>
          </div>
          <button type="button" onClick={undo} disabled={!canUndo} aria-label="Undo" title="Undo (Ctrl+Z)"
            className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-cream-100 dark:hover:bg-white/5 disabled:opacity-30">
            <ArrowCounterClockwise size={18} />
          </button>
          <button type="button" onClick={redo} disabled={!canRedo} aria-label="Redo" title="Redo (Ctrl+Shift+Z)"
            className="w-10 h-10 rounded-xl flex items-center justify-center hover:bg-cream-100 dark:hover:bg-white/5 disabled:opacity-30">
            <ArrowClockwise size={18} />
          </button>
          <a href={`/s/${store.slug}`} target="_blank" rel="noopener noreferrer" className="hidden sm:inline-flex items-center gap-1.5 h-10 px-3 rounded-xl text-sm font-medium hover:bg-cream-100 dark:hover:bg-white/5">
            View shop <ArrowSquareOut size={15} />
          </a>
          <button
            type="button"
            onClick={() => save()}
            disabled={(!dirty && !isNew) || saving}
            className="h-10 px-4 rounded-xl bg-brand-400 hover:bg-brand-500 text-white text-sm font-semibold disabled:opacity-40 inline-flex items-center gap-2"
          >
            {saving ? <CircleNotch size={16} className="animate-spin" /> : <Check size={16} weight="bold" />}
            {isNew ? 'Publish design' : 'Save'}
          </button>
        </div>
        {/* Phone: switch between editing and preview */}
        <div className="lg:hidden px-3 pb-2">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-cream-100 dark:bg-white/5 p-1" role="tablist">
            {(['edit', 'preview'] as const).map(tab => (
              <button key={tab} type="button" role="tab" aria-selected={mobileTab === tab} onClick={() => setMobileTab(tab)}
                className={`h-9 rounded-lg text-sm font-semibold ${mobileTab === tab ? 'bg-white dark:bg-dark-700 shadow-sm' : 'text-dark-800/60 dark:text-white/60'}`}>
                {tab === 'edit' ? 'Edit' : 'Preview'}
              </button>
            ))}
          </div>
        </div>
      </header>

      <div className="lg:flex">
        {/* ── Controls ─────────────────────────────────────────────────── */}
        <div className={`${mobileTab === 'edit' ? 'block' : 'hidden'} lg:block relative lg:w-[440px] lg:flex-shrink-0 lg:h-[calc(100dvh-3.5rem)] lg:overflow-y-auto lg:border-r border-cream-200 dark:border-white/10`}>
          <div className="p-4 sm:p-5 space-y-8 pb-28">
            <button type="button" onClick={() => setGuideOpen(true)}
              className="w-full text-left flex items-center gap-3.5 rounded-2xl bg-gradient-to-br from-brand-400/15 to-brand-400/5 border border-brand-400/30 p-4 hover:border-brand-400/60">
              <span className="w-11 h-11 rounded-xl bg-brand-400 text-white flex items-center justify-center flex-shrink-0"><MagicWand size={22} weight="fill" /></span>
              <span className="min-w-0">
                <span className="block font-semibold">Set up with a few questions</span>
                <span className="block text-sm text-dark-800/65 dark:text-white/60">Tell us what you sell and add your photos. We build the page for you.</span>
              </span>
            </button>

            {/* Shop details */}
            <section className="space-y-3">
              <h2 className="font-semibold">Your shop</h2>
              <PhotoField label="Logo" round shown={info.logo_url} onChange={logo_url => setInfo({ ...info, logo_url })} onRemove={() => setInfo({ ...info, logo_url: '' })} />
              <Field label="Shop name"><input className={field} value={info.name} onChange={e => setInfo({ ...info, name: e.target.value })} /></Field>
              <Field label="One line about your shop"><input className={field} value={info.tagline} placeholder="What you sell, in one line" onChange={e => setInfo({ ...info, tagline: e.target.value })} /></Field>
            </section>

            {(sampleHits.length > 0 || taglineIsDefault) && (
              <section className="rounded-2xl border border-amber-300 bg-amber-50 dark:border-amber-400/30 dark:bg-amber-400/10 p-4" aria-live="polite">
                <h2 className="font-semibold flex items-center gap-2">
                  <WarningCircle size={18} weight="fill" className="text-amber-600 dark:text-amber-400 flex-shrink-0" />
                  Sample words still on your page
                </h2>
                <p className="mt-1 text-sm text-dark-800/70 dark:text-white/65">
                  These came with the template. Customers see them, so change any that don’t describe your shop.
                </p>
                <ul className="mt-3 space-y-2">
                  {taglineIsDefault && (
                    <li className="rounded-xl bg-white dark:bg-dark-800 p-3">
                      <p className="text-xs font-medium text-dark-800/55 dark:text-white/50">One line about your shop</p>
                      <p className="text-sm mt-0.5 line-clamp-2">“{info.tagline}”</p>
                      <button type="button" onClick={() => setInfo({ ...info, tagline: '' })} className="mt-2 h-9 px-3 rounded-lg bg-dark-800 text-white dark:bg-white dark:text-dark-800 text-xs font-semibold">
                        Clear it and write your own
                      </button>
                    </li>
                  )}
                  {sampleHits.map(hit => (
                    <li key={`${hit.sectionId}-${hit.text}`} className="rounded-xl bg-white dark:bg-dark-800 p-3">
                      <p className="text-xs font-medium text-dark-800/55 dark:text-white/50">{hit.sectionLabel}</p>
                      <p className="text-sm mt-0.5 line-clamp-2">“{hit.text}”</p>
                      <div className="mt-2 flex flex-wrap gap-2">
                        <button type="button" onClick={() => editSection(hit.sectionId)} className="h-9 px-3 rounded-lg bg-dark-800 text-white dark:bg-white dark:text-dark-800 text-xs font-semibold">
                          Change it
                        </button>
                        <button type="button" onClick={() => setOption({ keptText: [...(draft.options?.keptText ?? []), hit.text] })} className="h-9 px-3 rounded-lg border border-dark-800/20 dark:border-white/20 text-xs font-medium">
                          It fits my shop
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {showingSamples && (
              <section className="rounded-2xl bg-cream-100 dark:bg-white/5 p-4">
                <h2 className="font-semibold">The products you see are samples</h2>
                <p className="mt-1 text-sm text-dark-800/70 dark:text-white/65">
                  Customers won’t see them.{' '}
                  {productCount === 0
                    ? 'Add them to your shop as hidden drafts, then change each name, price and picture to yours.'
                    : 'Your own products show here once you publish them.'}
                </p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {productCount === 0 && (
                    <button type="button" onClick={addSamples} disabled={addingSamples} className="h-10 px-3.5 rounded-xl bg-dark-800 text-white dark:bg-white dark:text-dark-800 text-sm font-semibold disabled:opacity-50">
                      {addingSamples ? 'Adding…' : 'Add these as drafts'}
                    </button>
                  )}
                  <a href="/admin/products" target="_blank" rel="noopener noreferrer" className="h-10 px-3 rounded-xl border border-dark-800/20 dark:border-white/20 text-sm font-medium inline-flex items-center gap-1.5">Open products <ArrowSquareOut size={15} /></a>
                </div>
              </section>
            )}

            {/* Template */}
            <section>
              <h2 className="font-semibold mb-1">Template</h2>
              <p className="text-sm text-dark-800/60 dark:text-white/55 mb-3">The overall look. You can switch any time; your text stays.</p>
              <div className="grid grid-cols-2 gap-1 rounded-xl bg-cream-100 dark:bg-white/5 p-1 mb-3" role="tablist" aria-label="Template style">
                {(['glass', 'classic'] as const).map(g => (
                  <button key={g} type="button" role="tab" aria-selected={group === g} onClick={() => setPickedGroup(g)}
                    className={`h-9 rounded-lg text-sm font-semibold ${group === g ? 'bg-white dark:bg-dark-700 shadow-sm' : 'text-dark-800/60 dark:text-white/60'}`}>
                    {g === 'glass' ? 'Liquid glass' : 'Classic styles'}
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                {TEMPLATES.filter(t => (t.family === 'glass') === (group === 'glass')).map(t => {
                  const selected = draft.template === t.id
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => chooseTemplate(t.id)}
                      aria-pressed={selected}
                      className={`text-left rounded-2xl border-2 overflow-hidden transition-colors ${selected ? 'border-brand-400' : 'border-transparent hover:border-cream-200 dark:hover:border-white/15'}`}
                    >
                      <TemplateThumb t={t} />
                      <div className="px-3 py-2 bg-white dark:bg-dark-800">
                        <p className="text-sm font-semibold flex items-center gap-1">{t.name}{selected && <Check size={13} weight="bold" className="text-brand-500" />}</p>
                        <p className="text-xs text-dark-800/55 dark:text-white/50 truncate">{t.bestFor}</p>
                      </div>
                    </button>
                  )
                })}
              </div>
              <p className="mt-3 text-sm text-dark-800/65 dark:text-white/60">{template.description}</p>
              {sectionsTouched && (
                <button type="button" onClick={() => { setDraft(d => d && { ...d, sections: template.defaultSections() }); setSectionsTouched(false) }}
                  className="mt-2 text-sm font-semibold text-brand-500 dark:text-brand-400">
                  Use {template.name}’s suggested sections instead
                </button>
              )}
            </section>

            {/* Colour themes */}
            <section>
              <h2 className="font-semibold mb-1">Colour themes</h2>
              <p className="text-sm text-dark-800/60 dark:text-white/55 mb-3">A main colour and background that go together. Tap one to try it.</p>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {COLOR_THEMES.map(th => {
                  const on = draft.accent === th.accent && options.background === th.background
                  return (
                    <button key={th.name} type="button" aria-pressed={on} onClick={() => applyPreset({ accent: th.accent }, { background: th.background })}
                      className={`rounded-xl border-2 p-1.5 text-left ${on ? 'border-brand-400' : 'border-cream-200 dark:border-white/10'}`}>
                      <span className="flex items-end h-10 rounded-lg p-1.5 border border-black/5" style={{ background: th.background }}>
                        <span className="h-3.5 w-8 rounded-full" style={{ background: th.accent }} />
                      </span>
                      <span className="block mt-1 px-0.5 text-xs font-medium truncate">{th.name}</span>
                    </button>
                  )
                })}
              </div>
            </section>

            {/* Colour */}
            <section>
              <h2 className="font-semibold mb-1">Main colour</h2>
              <p className="text-sm text-dark-800/60 dark:text-white/55 mb-3">Used for buttons and highlights. Match it to your logo.</p>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={() => setDraft(d => d && { ...d, accent: '' })}
                  className={`h-9 px-3 rounded-full border text-sm font-medium ${!draft.accent ? 'border-dark-800 dark:border-white' : 'border-cream-200 dark:border-white/15'}`}>
                  Template’s own
                </button>
                {ACCENT_PRESETS.map(c => (
                  <button key={c} type="button" aria-label={`Use colour ${c}`} onClick={() => setDraft(d => d && { ...d, accent: c })}
                    className={`w-9 h-9 rounded-full flex items-center justify-center ${draft.accent === c ? 'ring-2 ring-offset-2 ring-dark-800 dark:ring-white dark:ring-offset-dark-900' : ''}`}
                    style={{ background: c }}>
                    {draft.accent === c && <Check size={14} weight="bold" className="text-white" />}
                  </button>
                ))}
                <label className="relative w-9 h-9 rounded-full border border-dashed border-dark-800/30 dark:border-white/30 flex items-center justify-center cursor-pointer" title="Pick any colour">
                  <Plus size={14} weight="bold" />
                  <input type="color" value={accentValue} onChange={e => setDraft(d => d && { ...d, accent: e.target.value })} className="absolute inset-0 opacity-0 cursor-pointer" aria-label="Pick any colour" />
                </label>
              </div>
            </section>

            {/* Background and corners */}
            <section>
              <h2 className="font-semibold mb-1">Background</h2>
              <p className="text-sm text-dark-800/60 dark:text-white/55 mb-3">{template.family === 'glass' ? 'Colours the glass panel.' : 'The page colour.'} Text turns dark or light to stay readable.</p>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setOption({ background: '' })}
                  className={`h-9 px-3 rounded-full border text-sm font-medium ${!options.background ? 'border-dark-800 dark:border-white' : 'border-cream-200 dark:border-white/15'}`}>Template’s own</button>
                <label className={`relative h-9 pl-1.5 pr-3 rounded-full border text-sm font-medium inline-flex items-center gap-2 cursor-pointer ${options.background ? 'border-dark-800 dark:border-white' : 'border-cream-200 dark:border-white/15'}`}>
                  <span className="w-6 h-6 rounded-full border border-black/10" style={{ background: bgValue }} /> Pick a colour
                  <input type="color" value={bgValue} onChange={e => setOption({ background: e.target.value })} className="absolute inset-0 opacity-0 cursor-pointer" aria-label="Background colour" />
                </label>
              </div>
              <div className="mt-4"><Slider label="Rounded corners" value={options.radius ?? template.radius} max={36} unit=" px" onChange={radius => setOption({ radius })} /></div>
            </section>

            {/* Fonts */}
            <section>
              <h2 className="font-semibold mb-1">Fonts</h2>
              <p className="text-sm text-dark-800/60 dark:text-white/55 mb-3">Pick a ready-made pair, or choose each one below.</p>
              <div className="grid grid-cols-3 gap-2 mb-4">
                {FONT_PAIRS.map(fp => {
                  const on = options.displayFont === fp.display && options.bodyFont === fp.body
                  return (
                    <button key={fp.name} type="button" aria-pressed={on} onClick={() => setOption({ displayFont: fp.display, bodyFont: fp.body })}
                      className={`rounded-xl border-2 px-2 py-2.5 text-center ${on ? 'border-brand-400' : 'border-cream-200 dark:border-white/10'}`}>
                      <span className="block text-2xl leading-none truncate" style={{ fontFamily: FONT_CHOICES[fp.display]?.css }}>Aa</span>
                      <span className="block mt-1.5 text-xs font-medium" style={{ fontFamily: BODY_FONT_CHOICES[fp.body]?.css }}>{fp.name}</span>
                    </button>
                  )
                })}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <Field label="Headings">
                  <select className={field} value={options.displayFont || ''} onChange={e => setOption({ displayFont: e.target.value })}>
                    <option value="">Template’s own</option>
                    {Object.keys(FONT_CHOICES).map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </Field>
                <Field label="Text">
                  <select className={field} value={options.bodyFont || ''} onChange={e => setOption({ bodyFont: e.target.value })}>
                    <option value="">Template’s own</option>
                    {Object.keys(BODY_FONT_CHOICES).map(n => <option key={n} value={n}>{n}</option>)}
                  </select>
                </Field>
              </div>
            </section>

            {/* Product photos */}
            {!['menu', 'services'].includes(template.products) && (
              <section>
                <h2 className="font-semibold mb-1">Product photo shape</h2>
                <p className="text-sm text-dark-800/60 dark:text-white/55 mb-3">Tall suits clothes and bottles; square suits food and gadgets.</p>
                <div className="flex flex-wrap gap-2">
                  {([['', 'Template’s own'], ...Object.entries(PHOTO_SHAPES).map(([k, v]) => [k, v.label])] as [PhotoShape, string][]).map(([k, label]) => {
                    const on = (options.photoShape || '') === k
                    const ratio = k ? PHOTO_SHAPES[k as Exclude<PhotoShape, ''>].ratio : template.imageRatio
                    return (
                      <button key={k || 'own'} type="button" aria-pressed={on} onClick={() => setOption({ photoShape: k })}
                        className={`h-11 pl-2 pr-3 rounded-xl border text-sm font-medium inline-flex items-center gap-2 ${on ? 'border-dark-800 dark:border-white' : 'border-cream-200 dark:border-white/15'}`}>
                        <span className="h-7 flex items-center"><span className="block h-full bg-cream-300 dark:bg-white/25 rounded-[3px]" style={{ aspectRatio: ratio }} /></span>
                        {label}
                      </button>
                    )
                  })}
                </div>
              </section>
            )}

            {template.family === 'glass' && (
              <section>
                <h2 className="font-semibold mb-1">Liquid glass</h2>
                <Toggle label="Glass surfaces" hint="Turn off for solid panels" checked={options.glass} onChange={glass => setOption({ glass })} />
                <Slider label="Blur" value={options.blur} max={40} unit=" px" disabled={!options.glass} onChange={blur => setOption({ blur })} />
                <Slider label="Tint" value={options.tint} max={100} unit="%" disabled={!options.glass} onChange={tint => setOption({ tint })} />
                <p className="text-xs text-dark-800/55 dark:text-white/50">More tint makes text easier to read over a busy photo.</p>
                <h2 className="font-semibold mt-5 mb-1">Motion</h2>
                <Toggle label="Spring tab bar" checked={options.springBar} onChange={springBar => setOption({ springBar })} />
                <Toggle label="Parallax photo" hint="The photo moves slower than the page" checked={options.parallax} onChange={parallax => setOption({ parallax })} />
                <Toggle label="Cards blur in on scroll" checked={options.blurIn} onChange={blurIn => setOption({ blurIn })} />
              </section>
            )}

            {/* Sections */}
            <section>
              <h2 className="font-semibold mb-1">Sections</h2>
              <p className="text-sm text-dark-800/60 dark:text-white/55 mb-3">Top to bottom, the order they appear on your page. You can also tap any part of the preview to edit it.</p>
              <p className={labelCls}>Start from a layout</p>
              <div className="flex gap-2 overflow-x-auto pb-3 -mx-1 px-1 scrollbar-hide">
                {PAGE_LAYOUTS.map(l => (
                  <button key={l.id} type="button" onClick={() => updateSections(() => applyLayout(draft, l))}
                    className="flex-shrink-0 w-36 rounded-xl border border-cream-200 dark:border-white/10 bg-white dark:bg-dark-800 p-2.5 text-left hover:border-dark-800/40 dark:hover:border-white/40">
                    <span className="flex flex-col gap-0.5 mb-2" aria-hidden="true">
                      {l.sections.slice(0, 6).map((x, i) => <span key={i} className={`block h-1.5 rounded-full ${x === 'catalog' ? 'bg-brand-400 w-full' : x === 'hero' ? 'bg-dark-800/50 dark:bg-white/50 w-full h-2.5' : 'bg-cream-300 dark:bg-white/20 w-3/4'}`} />)}
                    </span>
                    <span className="block text-sm font-semibold">{l.name}</span>
                    <span className="block text-xs text-dark-800/55 dark:text-white/50 truncate">{l.hint}</span>
                  </button>
                ))}
              </div>
              <ul className="space-y-2">
                {draft.sections.map((sec, i) => {
                  const meta = SECTION_INFO[sec.type]
                  const expanded = open === sec.id
                  const required = sec.type === 'catalog'
                  return (
                    <li key={sec.id} id={`edit-${sec.id}`} className={`scroll-mt-28 rounded-2xl border bg-white dark:bg-dark-800 ${sec.hidden ? 'border-dashed border-cream-200 dark:border-white/10 opacity-70' : 'border-cream-200 dark:border-white/10'}`}>
                      <div className="flex items-center gap-1 p-2">
                        <div className="flex flex-col">
                          <button type="button" aria-label={`Move ${meta.label} up`} disabled={i === 0} onClick={() => move(i, -1)} className="w-8 h-6 flex items-center justify-center rounded-md disabled:opacity-25 hover:bg-cream-100 dark:hover:bg-white/5"><ArrowUp size={14} weight="bold" /></button>
                          <button type="button" aria-label={`Move ${meta.label} down`} disabled={i === draft.sections.length - 1} onClick={() => move(i, 1)} className="w-8 h-6 flex items-center justify-center rounded-md disabled:opacity-25 hover:bg-cream-100 dark:hover:bg-white/5"><ArrowDown size={14} weight="bold" /></button>
                        </div>
                        <button type="button" onClick={() => setOpen(expanded ? null : sec.id)} aria-expanded={expanded} className="flex-1 min-w-0 text-left px-1.5 py-1">
                          <span className="block text-sm font-semibold truncate">{meta.label}</span>
                          <span className="block text-xs text-dark-800/55 dark:text-white/50 truncate">{sec.hidden ? 'Hidden' : meta.hint}</span>
                        </button>
                        {!required && (
                          <button type="button" aria-label={sec.hidden ? `Show ${meta.label}` : `Hide ${meta.label}`}
                            onClick={() => updateSections(list => list.map(x => (x.id === sec.id ? { ...x, hidden: !x.hidden } : x)))}
                            className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-cream-100 dark:hover:bg-white/5 text-dark-800/60 dark:text-white/60">
                            {sec.hidden ? <EyeSlash size={17} /> : <Eye size={17} />}
                          </button>
                        )}
                        <button type="button" aria-label={expanded ? 'Close' : `Edit ${meta.label}`} onClick={() => setOpen(expanded ? null : sec.id)}
                          className="w-9 h-9 rounded-xl flex items-center justify-center hover:bg-cream-100 dark:hover:bg-white/5">
                          <CaretDown size={16} weight="bold" className={`transition-transform ${expanded ? 'rotate-180' : ''}`} />
                        </button>
                      </div>
                      {expanded && (
                        <div className="px-3 pb-3 pt-1 border-t border-cream-100 dark:border-white/5 space-y-3">
                          <SectionFields
                            section={sec}
                            storeName={info.name || store.name}
                            tagline={info.tagline || null}
                            heroImages={store.hero_images || []}
                            templatePhoto={template.photo || (template.family === 'glass' ? template.scene : undefined)}
                            samples={samples}
                            noHeroButton={template.family === 'glass' || template.family === 'bold'}
                            onChange={props => updateSections(list => list.map(x => (x.id === sec.id ? { ...x, props } : x)))}
                          />
                          <div className="flex flex-wrap gap-x-5 gap-y-2">
                            {REPEATABLE.has(sec.type) && (
                              <button type="button" onClick={() => duplicate(sec)} className="inline-flex items-center gap-1.5 text-xs font-medium">
                                <Copy size={13} /> Duplicate
                              </button>
                            )}
                            {!required && (
                              <button type="button" onClick={() => updateSections(list => list.filter(x => x.id !== sec.id))}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-red-600 dark:text-red-400">
                                <Trash size={13} /> Remove this section
                              </button>
                            )}
                          </div>
                        </div>
                      )}
                    </li>
                  )
                })}
              </ul>

              <div className="mt-4">
                <p className={labelCls}>Add a section</p>
                <div className="flex flex-wrap gap-2">
                  {(Object.keys(SECTION_INFO) as SectionType[]).filter(tp => REPEATABLE.has(tp) || !presentTypes.has(tp)).map(tp => (
                    <button key={tp} type="button" onClick={() => addSection(tp)} title={SECTION_INFO[tp].hint}
                      className="h-9 px-3 rounded-full border border-cream-200 dark:border-white/15 text-sm inline-flex items-center gap-1.5 hover:border-dark-800/40 dark:hover:border-white/40">
                      <Plus size={13} weight="bold" /> {SECTION_INFO[tp].label}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            <div className="flex gap-2.5 rounded-2xl bg-cream-100 dark:bg-white/5 p-4 text-sm text-dark-800/70 dark:text-white/65">
              <Info size={18} className="flex-shrink-0 mt-0.5" />
              <p>
                Your WhatsApp number, social links, opening hours and delivery fee come from{' '}
                <Link to="/admin/settings" className="font-semibold underline underline-offset-2">store settings</Link>.
              </p>
            </div>
          </div>
        </div>

        {/* ── Live preview ─────────────────────────────────────────────── */}
        <div className={`${mobileTab === 'preview' ? 'block' : 'hidden'} lg:block flex-1 lg:h-[calc(100dvh-3.5rem)] lg:overflow-hidden`}>
          <div className="flex flex-wrap items-center justify-center gap-2 py-3">
            <span className="hidden lg:contents">
              {(['phone', 'desktop'] as const).map(dv => (
                <button key={dv} type="button" onClick={() => setDevice(dv)} aria-pressed={device === dv}
                  className={`h-8 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 border ${device === dv ? 'border-dark-800 dark:border-white' : 'border-cream-200 dark:border-white/15 text-dark-800/60 dark:text-white/60'}`}>
                  {dv === 'phone' ? <DeviceMobile size={13} /> : <Desktop size={13} />} {dv === 'phone' ? 'Phone' : 'Computer'}
                </button>
              ))}
              <span className="w-px h-5 bg-cream-200 dark:bg-white/15 mx-1" />
            </span>
            {(['light', 'dark'] as const).map(m => (
              <button key={m} type="button" onClick={() => setPreviewMode(m)} aria-pressed={previewMode === m}
                className={`h-8 px-3 rounded-full text-xs font-semibold inline-flex items-center gap-1.5 border ${previewMode === m ? 'border-dark-800 dark:border-white' : 'border-cream-200 dark:border-white/15 text-dark-800/60 dark:text-white/60'}`}>
                {m === 'light' ? <Sun size={13} /> : <Moon size={13} />} {m === 'light' ? 'Light' : 'Dark'}
              </button>
            ))}
          </div>
          <div className="px-3 pb-24 lg:pb-6 lg:h-[calc(100%-3.5rem)] flex justify-center">
            <div className={`w-full h-[78dvh] lg:h-full overflow-hidden shadow-xl bg-white ${
              device === 'phone' ? 'max-w-[400px] rounded-[2.25rem] border-[6px] border-dark-800 dark:border-dark-700' : 'max-w-[1100px] rounded-xl border border-cream-200 dark:border-white/10'
            }`}>
              <PreviewFrame title="Shop preview" className="w-full h-full block border-0">
                {/* eslint-disable-next-line jsx-a11y/click-events-have-key-events */}
                <div onClick={editFromPreview} className="[&_[data-section-id]]:cursor-pointer">
                  <StoreView design={draft} store={previewStore} products={previewProducts} preview forceMode={previewMode} />
                </div>
              </PreviewFrame>
            </div>
          </div>
        </div>
      </div>

      {guideOpen && (
        <SetupGuide
          store={{ name: info.name || store.name, tagline: info.tagline, description: store.description, business_category: store.business_category, logo_url: info.logo_url }}
          previewStore={previewStore}
          products={products}
          initialBusiness={getBusiness(draft.business) ?? businessFromCategory(store.business_category)}
          saving={saving}
          onApply={applyGuide}
          onClose={() => {
            sessionStorage.setItem(`guide-closed-${store.id}`, '1')
            if (params.get('guide')) { params.delete('guide'); setParams(params, { replace: true }) }
            setGuideOpen(false)
          }}
        />
      )}
    </div>
  )
}
