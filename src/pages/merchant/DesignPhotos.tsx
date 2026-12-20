/** Picture controls for "Design your shop": upload, pick a sample, or remove. */
import { useRef, useState } from 'react'
import { toast } from 'sonner'
import { ArrowLeft, ArrowRight, CircleNotch, Image as ImageIcon, Plus, Trash, UploadSimple } from '@phosphor-icons/react'
import { uploadStoreImage } from '../../lib/uploadStoreImage'
import { SAMPLE_KINDS, SCENES, samplePictures, type SampleKind } from '../../storefront/samples'

const button = 'h-10 px-3 rounded-xl border border-cream-200 dark:border-white/15 text-sm font-medium inline-flex items-center gap-1.5 hover:border-dark-800/40 dark:hover:border-white/40 disabled:opacity-50'

/** Uploads one or more pictures and hands back their addresses. */
function UploadButton({ label, multiple, primary, onDone }: { label: string; multiple?: boolean; primary?: boolean; onDone: (urls: string[]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const upload = async (files: FileList | null) => {
    if (!files?.length) return
    setBusy(true)
    const urls: string[] = []
    try {
      for (const file of Array.from(files)) urls.push(await uploadStoreImage(file, 'shop-design'))
    } catch (err) {
      toast.error(`Couldn’t upload that picture: ${err instanceof Error ? err.message : 'please try again'}`)
    }
    // Keep the ones that made it, even if a later one failed
    if (urls.length) onDone(urls)
    setBusy(false)
    if (input.current) input.current.value = ''
  }

  return (
    <>
      <input ref={input} type="file" accept="image/*" multiple={multiple} className="hidden" onChange={e => upload(e.target.files)} />
      <button type="button" disabled={busy} onClick={() => input.current?.click()}
        className={primary ? 'h-10 px-3.5 rounded-xl bg-dark-800 text-white dark:bg-white dark:text-dark-800 text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-50' : button}>
        {busy ? <CircleNotch size={16} className="animate-spin" /> : <UploadSimple size={16} />} {busy ? 'Uploading…' : label}
      </button>
    </>
  )
}

function SamplePicker({ startWith, onPick }: { startWith: SampleKind; onPick: (src: string) => void }) {
  const [tab, setTab] = useState<SampleKind | 'scenes'>('scenes')
  const kinds = [...SAMPLE_KINDS].sort((a, b) => Number(b.kind === startWith) - Number(a.kind === startWith))
  const pictures = tab === 'scenes' ? SCENES : samplePictures(tab)
  return (
    <div className="mt-3 rounded-xl border border-cream-200 dark:border-white/10 p-3">
      <div className="flex gap-1.5 overflow-x-auto pb-2 scrollbar-hide">
        {[{ kind: 'scenes' as const, label: 'Backgrounds' }, ...kinds].map(k => (
          <button key={k.kind} type="button" aria-pressed={tab === k.kind} onClick={() => setTab(k.kind)}
            className={`h-8 px-3 rounded-full text-xs font-semibold flex-shrink-0 ${tab === k.kind ? 'bg-dark-800 text-white dark:bg-white dark:text-dark-800' : 'bg-cream-100 dark:bg-white/5'}`}>{k.label}</button>
        ))}
      </div>
      <div className="grid grid-cols-4 gap-2">
        {pictures.map((src, i) => (
          <button key={src} type="button" aria-label={`Use sample picture ${i + 1}`} onClick={() => onPick(src)} className="rounded-lg overflow-hidden hover:ring-2 hover:ring-brand-400">
            <img src={src} alt="" loading="lazy" className="w-full aspect-square object-cover" />
          </button>
        ))}
      </div>
    </div>
  )
}

/** One picture. `shown` is what the page displays now, including fallbacks. */
export function PhotoField({ label, hint, shown, round, samples, onChange, onRemove }: {
  label: string; hint?: string; shown?: string | null; round?: boolean; samples?: SampleKind; onChange: (src: string) => void; onRemove?: () => void
}) {
  const [picking, setPicking] = useState(false)
  return (
    <div>
      <p className="text-xs font-medium text-dark-800/70 dark:text-white/65 mb-1.5">{label}</p>
      <div className="flex items-center gap-3">
        <div className={`w-20 h-20 flex-shrink-0 overflow-hidden bg-cream-100 dark:bg-white/5 flex items-center justify-center ${round ? 'rounded-full' : 'rounded-xl'}`}>
          {shown ? <img src={shown} alt="" className="w-full h-full object-cover" /> : <ImageIcon size={22} className="text-dark-800/40 dark:text-white/40" />}
        </div>
        <div className="flex flex-wrap gap-2">
          <UploadButton primary label={shown ? 'Change photo' : 'Add photo'} onDone={urls => { onChange(urls[0]); setPicking(false) }} />
          {samples && <button type="button" aria-expanded={picking} onClick={() => setPicking(v => !v)} className={button}><ImageIcon size={16} /> Samples</button>}
          {shown && onRemove && <button type="button" onClick={onRemove} className={button}><Trash size={16} /> Remove</button>}
        </div>
      </div>
      {hint && <p className="mt-1.5 text-xs text-dark-800/55 dark:text-white/50">{hint}</p>}
      {picking && samples && <SamplePicker startWith={samples} onPick={src => { onChange(src); setPicking(false) }} />}
    </div>
  )
}

export function GalleryField({ images, samples, onChange }: { images: string[]; samples: SampleKind; onChange: (images: string[]) => void }) {
  const [picking, setPicking] = useState(false)
  const swap = (i: number, j: number) => { const next = [...images];[next[i], next[j]] = [next[j], next[i]]; onChange(next) }
  const small = 'w-8 h-8 flex items-center justify-center disabled:opacity-30'
  return (
    <div>
      <div className="grid grid-cols-3 gap-2 mb-3">
        {images.map((src, i) => (
          <div key={src + i} className="rounded-xl overflow-hidden border border-cream-200 dark:border-white/10">
            <img src={src} alt={`Photo ${i + 1}`} className="w-full aspect-square object-cover" />
            <div className="flex justify-between">
              <button type="button" aria-label={`Move photo ${i + 1} earlier`} disabled={i === 0} onClick={() => swap(i, i - 1)} className={small}><ArrowLeft size={14} /></button>
              <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => onChange(images.filter((_, j) => j !== i))} className={small}><Trash size={14} /></button>
              <button type="button" aria-label={`Move photo ${i + 1} later`} disabled={i === images.length - 1} onClick={() => swap(i, i + 1)} className={small}><ArrowRight size={14} /></button>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2">
        <UploadButton primary multiple label="Add photos" onDone={urls => onChange([...images, ...urls])} />
        <button type="button" aria-expanded={picking} onClick={() => setPicking(v => !v)} className={button}><Plus size={16} /> Samples</button>
      </div>
      {picking && <SamplePicker startWith={samples} onPick={src => onChange([...images, src])} />}
    </div>
  )
}
