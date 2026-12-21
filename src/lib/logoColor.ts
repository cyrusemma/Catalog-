/**
 * The main colour of a logo or photo: the most common vivid colour, ignoring
 * white, black and greys. Returns #rrggbb, or null when the picture has no
 * clear colour (or can't be read).
 */
export async function mainColor(src: File | string): Promise<string | null> {
  const url = typeof src === 'string' ? src : URL.createObjectURL(src)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.crossOrigin = 'anonymous'
      el.onload = () => resolve(el)
      el.onerror = reject
      el.src = url
    })
    const size = 48
    const canvas = document.createElement('canvas')
    canvas.width = size
    canvas.height = size
    const ctx = canvas.getContext('2d', { willReadFrequently: true })
    if (!ctx) return null
    ctx.drawImage(img, 0, 0, size, size)
    const data = ctx.getImageData(0, 0, size, size).data

    // Group similar colours into buckets and weight each by how vivid it is.
    const buckets = new Map<number, { n: number; r: number; g: number; b: number }>()
    for (let i = 0; i < data.length; i += 4) {
      if (data[i + 3] < 128) continue
      const r = data[i], g = data[i + 1], b = data[i + 2]
      const max = Math.max(r, g, b), min = Math.min(r, g, b)
      const sat = max === 0 ? 0 : (max - min) / max
      if (sat < 0.25 || max < 40 || (max > 245 && sat < 0.35)) continue
      const key = ((r >> 5) << 6) | ((g >> 5) << 3) | (b >> 5)
      const w = sat * sat
      const cur = buckets.get(key) ?? { n: 0, r: 0, g: 0, b: 0 }
      cur.n += w; cur.r += r * w; cur.g += g * w; cur.b += b * w
      buckets.set(key, cur)
    }
    let best: { n: number; r: number; g: number; b: number } | null = null
    for (const v of buckets.values()) if (!best || v.n > best.n) best = v
    if (!best || best.n < 2) return null
    const hex = (v: number) => Math.round(v / best!.n).toString(16).padStart(2, '0')
    return `#${hex(best.r)}${hex(best.g)}${hex(best.b)}`.toUpperCase()
  } catch {
    return null
  } finally {
    if (typeof src !== 'string') URL.revokeObjectURL(url)
  }
}
