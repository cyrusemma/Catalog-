import { describe, expect, it } from 'vitest'
import { sizedImage, sizedSrcSet } from './imageSize'

const up = 'https://abc.supabase.co/storage/v1/object/public/product-images/a.png'

describe('sizedImage', () => {
  it('asks Supabase for a resized photo, rounded up to a standard width', () => {
    expect(sizedImage(up, 180)).toBe('https://abc.supabase.co/storage/v1/render/image/public/product-images/a.png?width=200&quality=70&resize=contain')
  })
  it('leaves photos from other sites, GIFs and empty values alone', () => {
    expect(sizedImage('https://gh.jumia.is/x.jpg', 200)).toBe('https://gh.jumia.is/x.jpg')
    expect(sizedImage(up.replace('.png', '.gif'), 200)).toBe(up.replace('.png', '.gif'))
    expect(sizedImage(null, 200)).toBe('')
  })
  it('caps at the largest width and gives a 2x pair for sharp screens', () => {
    expect(sizedImage(up, 5000)).toContain('width=1280')
    expect(sizedSrcSet(up, 200)).toContain('width=400')
    expect(sizedSrcSet('https://gh.jumia.is/x.jpg', 200)).toBeUndefined()
  })
})
