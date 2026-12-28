/**
 * Ask Supabase for a photo at the size it's shown instead of the full upload.
 * A product photo can be an 800 KB PNG; at card size it comes back as a ~20 KB
 * WebP (Supabase picks WebP when the browser accepts it). Photos stored
 * anywhere else are returned unchanged.
 */
const OBJECT_PATH = '/storage/v1/object/public/'
const RENDER_PATH = '/storage/v1/render/image/public/'

/** Widths we request, so the same photo is cached once per size bucket. */
const STEPS = [96, 200, 400, 640, 960, 1280]

export function sizedImage(url: string | null | undefined, width: number, quality = 70): string {
  if (!url) return ''
  if (!url.includes('.supabase.co' + OBJECT_PATH)) return url
  // GIFs and SVGs aren't resized by Supabase; leave them alone.
  if (/\.(gif|svg)(\?|$)/i.test(url)) return url
  const step = STEPS.find(s => s >= width) ?? STEPS[STEPS.length - 1]
  const [base, query] = url.split('?')
  const params = new URLSearchParams(query)
  params.set('width', String(step))
  params.set('quality', String(quality))
  params.set('resize', 'contain')
  return base.replace(OBJECT_PATH, RENDER_PATH) + '?' + params.toString()
}

/** A srcset pairing a 1x and a 2x photo, for sharp images on phone screens. */
export function sizedSrcSet(url: string | null | undefined, width: number): string | undefined {
  if (!url || !url.includes('.supabase.co' + OBJECT_PATH)) return undefined
  return `${sizedImage(url, width)} 1x, ${sizedImage(url, width * 2)} 2x`
}

/** Width-described sources so the browser picks the right size for the screen. */
export function sizedSrcSetW(url: string | null | undefined, widths: number[]): string | undefined {
  if (!url || !url.includes('.supabase.co' + OBJECT_PATH) || /\.(gif|svg)(\?|$)/i.test(url)) return undefined
  return widths.map(w => `${sizedImage(url, w)} ${w}w`).join(', ')
}
