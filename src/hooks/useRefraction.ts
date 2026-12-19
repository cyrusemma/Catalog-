/**
 * useRefraction: bends what is behind a glass element at its rim, like the
 * edge of a lens (Apple's Liquid Glass look).
 *
 * Works in Chromium browsers (Chrome on Android, Edge, Samsung Internet),
 * which can run an SVG displacement filter as a backdrop-filter. Everywhere
 * else, and when the person asks for reduced transparency, it does nothing and
 * the element keeps its plain CSS blur.
 *
 * Adapted from refraction.js in xenitv1/liquid-glass-skill
 * (https://github.com/xenitv1/liquid-glass-skill), MIT License,
 * Copyright (c) 2026 Xenit (Mehmet).
 */
import { useEffect, type RefObject } from 'react'

const SVG_NS = 'http://www.w3.org/2000/svg'
let filterCount = 0

function isChromium() {
  const brands = (navigator as Navigator & { userAgentData?: { brands?: { brand: string }[] } }).userAgentData?.brands
  if (brands?.some(b => /Chromium/.test(b.brand))) return true
  const ua = navigator.userAgent
  return /Chrome\/\d+/.test(ua) && !/Firefox|FxiOS|EdgiOS|CriOS/.test(ua)
}

function refractionSupported() {
  if (typeof window === 'undefined' || !isChromium()) return false
  if (!window.CSS?.supports('backdrop-filter', 'url(#a)')) return false
  return !window.matchMedia('(prefers-reduced-transparency: reduce)').matches
}

let defsEl: SVGDefsElement | null = null
function ensureDefs() {
  if (defsEl && defsEl.isConnected) return defsEl
  const svg = document.createElementNS(SVG_NS, 'svg')
  svg.setAttribute('aria-hidden', 'true')
  svg.setAttribute('width', '0')
  svg.setAttribute('height', '0')
  svg.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden;pointer-events:none'
  defsEl = document.createElementNS(SVG_NS, 'defs')
  svg.appendChild(defsEl)
  document.body.appendChild(svg)
  return defsEl
}

/** Signed distance to a rounded rectangle centred at 0,0, with its outward normal. */
function roundedRectField(x: number, y: number, hw: number, hh: number, r: number) {
  const ax = Math.abs(x), ay = Math.abs(y)
  const qx = ax - (hw - r), qy = ay - (hh - r)
  const sx = x < 0 ? -1 : 1, sy = y < 0 ? -1 : 1
  if (qx > 0 && qy > 0) {
    const len = Math.hypot(qx, qy) || 1
    return { d: len - r, nx: (qx / len) * sx, ny: (qy / len) * sy }
  }
  return qx > qy ? { d: qx - r, nx: sx, ny: 0 } : { d: qy - r, nx: 0, ny: sy }
}

/** Displacement map: red = x shift, green = y shift, 128 = none. */
function buildMap(w: number, h: number, radius: number, bezel: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  const img = ctx.createImageData(w, h)
  const data = img.data
  const hw = w / 2, hh = h / 2
  for (let py = 0; py < h; py++) {
    for (let px = 0; px < w; px++) {
      const f = roundedRectField(px + 0.5 - hw, py + 0.5 - hh, hw, hh, radius)
      const inside = -f.d
      let vx = 0, vy = 0
      if (inside < bezel && inside > -1) {
        const t = 1 - Math.max(0, inside) / bezel
        const m = Math.pow(t * t * (3 - 2 * t), 1.6)
        vx = -f.nx * m
        vy = -f.ny * m
      }
      const i = (py * w + px) * 4
      data[i] = Math.round(128 + vx * 127)
      data[i + 1] = Math.round(128 + vy * 127)
      data[i + 2] = 128
      data[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return canvas.toDataURL('image/png')
}

type Options = {
  /** Rim width in px. */
  bezel?: number
  /** Blur applied after bending, px. Low values keep it clear. */
  blur?: number
  /** 0–2, how far the rim pulls. */
  strength?: number
  /** Colour fringing at the rim, 0–0.2. */
  dispersion?: number
  saturate?: number
}

export function useRefraction(ref: RefObject<HTMLElement | null>, opts: Options = {}) {
  const { bezel = 14, blur = 10, strength = 1, dispersion = 0, saturate = 180 } = opts

  useEffect(() => {
    const el = ref.current
    if (!el || !refractionSupported()) return

    const id = `lg-refract-${++filterCount}`
    let lastKey = ''

    const apply = () => {
      // Layout size, so transforms (scale) don't force a redraw.
      const w = Math.round(el.offsetWidth), h = Math.round(el.offsetHeight)
      if (w < 8 || h < 8) return
      const radius = Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2)
      const band = Math.min(bezel, Math.min(w, h) * 0.32)
      const scale = Math.round(band * 1.2 * strength)
      const key = [w, h, radius, band, scale].join('|')
      if (key === lastKey) return
      const href = buildMap(w, h, radius, band)
      if (!href) return
      lastKey = key

      document.getElementById(id)?.remove()
      const filter = document.createElementNS(SVG_NS, 'filter')
      filter.setAttribute('id', id)
      filter.setAttribute('x', '0')
      filter.setAttribute('y', '0')
      filter.setAttribute('width', String(w))
      filter.setAttribute('height', String(h))
      filter.setAttribute('filterUnits', 'userSpaceOnUse')
      filter.setAttribute('color-interpolation-filters', 'sRGB')
      const node = (tag: string, attrs: Record<string, string | number>) => {
        const n = document.createElementNS(SVG_NS, tag)
        Object.entries(attrs).forEach(([k, v]) => n.setAttribute(k, String(v)))
        filter.appendChild(n)
      }
      node('feImage', { href, x: 0, y: 0, width: w, height: h, preserveAspectRatio: 'none', result: 'raw' })
      node('feGaussianBlur', { in: 'raw', stdDeviation: Math.max(1.5, band * 0.25).toFixed(1), result: 'map' })
      if (dispersion > 0) {
        const channels = [
          { c: 'r', s: scale, m: '1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0' },
          { c: 'g', s: scale * (1 - dispersion), m: '0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0' },
          { c: 'b', s: scale * (1 - 2 * dispersion), m: '0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0' },
        ]
        channels.forEach(ch => {
          node('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', scale: ch.s.toFixed(2), xChannelSelector: 'R', yChannelSelector: 'G', result: `d${ch.c}` })
          node('feColorMatrix', { in: `d${ch.c}`, type: 'matrix', values: ch.m, result: ch.c })
        })
        node('feComposite', { in: 'r', in2: 'g', operator: 'arithmetic', k1: 0, k2: 1, k3: 1, k4: 0, result: 'rg' })
        node('feComposite', { in: 'rg', in2: 'b', operator: 'arithmetic', k1: 0, k2: 1, k3: 1, k4: 0 })
      } else {
        node('feDisplacementMap', { in: 'SourceGraphic', in2: 'map', scale, xChannelSelector: 'R', yChannelSelector: 'G' })
      }
      ensureDefs().appendChild(filter)

      const value = `url(#${id}) blur(${blur}px) saturate(${saturate}%)`
      el.style.setProperty('backdrop-filter', value)
      el.style.setProperty('-webkit-backdrop-filter', value)
      el.classList.add('is-refracting')
    }

    apply()
    const ro = new ResizeObserver(apply)
    ro.observe(el)
    return () => {
      ro.disconnect()
      document.getElementById(id)?.remove()
      el.style.removeProperty('backdrop-filter')
      el.style.removeProperty('-webkit-backdrop-filter')
      el.classList.remove('is-refracting')
    }
  }, [ref, bezel, blur, strength, dispersion, saturate])
}
