import { useEffect } from 'react'

interface PwaConfig {
  name: string
  shortName: string
  startUrl: string
  themeColor?: string
  backgroundColor?: string
  iconUrl?: string | null
}

interface ManifestIcon {
  src: string
  sizes: string
  type?: string
  purpose: string
}

const absolute = (url: string) => new URL(url, window.location.origin).href

/**
 * Android only accepts square icons of at least 144px, and owners upload logos
 * of any shape. Use a good logo as it is; centre any other on a white square.
 */
async function logoIcon(url: string): Promise<ManifestIcon> {
  const src = absolute(url)
  const img = new Image()
  img.crossOrigin = 'anonymous'
  // Its own address, so a copy cached for <img> (unreadable here) isn't reused.
  const request = new URL(src)
  request.searchParams.set('icon', '1')
  img.src = request.href
  await img.decode()
  const { naturalWidth: w, naturalHeight: h } = img
  if (w === h && w >= 192) return { src, sizes: `${w}x${h}`, purpose: 'any' }

  const size = 512
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d')
  if (!ctx || !w || !h) throw new Error('Logo has no size')
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, size, size)
  const scale = Math.min(size / w, size / h)
  ctx.drawImage(img, (size - w * scale) / 2, (size - h * scale) / 2, w * scale, h * scale)
  return { src: canvas.toDataURL('image/png'), sizes: `${size}x${size}`, type: 'image/png', purpose: 'any' }
}

export function useDynamicPWA(config: PwaConfig | null) {
  useEffect(() => {
    if (!config) {
      // Revert to default if config is null
      resetToDefaultManifest()
      return
    }

    // 1. Update Apple Mobile Web App Title
    let appleTitle = document.querySelector<HTMLMetaElement>('meta[name="apple-mobile-web-app-title"]')
    if (appleTitle) {
      appleTitle.setAttribute('content', config.shortName)
    }

    // 2. Update Apple Touch Icon
    if (config.iconUrl) {
      let appleIcon = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]')
      if (appleIcon) {
        appleIcon.setAttribute('href', config.iconUrl)
      } else {
        const link = document.createElement('link')
        link.rel = 'apple-touch-icon'
        link.href = config.iconUrl
        document.head.appendChild(link)
      }
    }

    // 3. Generate and inject dynamic manifest. It is served from a blob: URL,
    // which relative addresses can't resolve against: Chrome drops them and
    // then refuses to install the shop as an app. Every URL must be absolute.
    let cancelled = false
    let manifestUrl = ''
    const publish = (icons: ManifestIcon[]) => {
      const manifest = {
        name: config.name,
        short_name: config.shortName,
        start_url: absolute(config.startUrl),
        scope: absolute(config.startUrl),
        display: 'standalone',
        background_color: config.backgroundColor || '#0f0a05',
        theme_color: config.themeColor || '#0f0a05',
        icons,
      }
      const previousUrl = manifestUrl
      manifestUrl = URL.createObjectURL(new Blob([JSON.stringify(manifest)], { type: 'application/json' }))

      let manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')
      if (manifestLink) {
        // Store original href just in case
        if (!manifestLink.hasAttribute('data-original-href')) {
          manifestLink.setAttribute('data-original-href', manifestLink.getAttribute('href') || '/manifest.webmanifest')
        }
        manifestLink.setAttribute('href', manifestUrl)
      } else {
        manifestLink = document.createElement('link')
        manifestLink.rel = 'manifest'
        manifestLink.href = manifestUrl
        document.head.appendChild(manifestLink)
      }
      if (previousUrl) URL.revokeObjectURL(previousUrl)
    }

    publish([
      { src: absolute('/pwa-192x192.png'), sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: absolute('/pwa-512x512.png'), sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
    ])
    if (config.iconUrl) {
      logoIcon(config.iconUrl)
        .then(icon => { if (!cancelled) publish([icon]) })
        .catch(() => { /* Logo can't be read: the Catalog icon stays. */ })
    }

    return () => {
      cancelled = true
      URL.revokeObjectURL(manifestUrl)
      resetToDefaultManifest()
    }
  }, [
    config?.name,
    config?.shortName,
    config?.startUrl,
    config?.themeColor,
    config?.backgroundColor,
    config?.iconUrl
  ])
}

function resetToDefaultManifest() {
  let appleTitle = document.querySelector<HTMLMetaElement>('meta[name="apple-mobile-web-app-title"]')
  if (appleTitle) {
    appleTitle.setAttribute('content', 'Catalog')
  }

  let appleIcon = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]')
  if (appleIcon) {
    appleIcon.setAttribute('href', '/apple-touch-icon.png')
  }

  let manifestLink = document.querySelector<HTMLLinkElement>('link[rel="manifest"]')
  if (manifestLink && manifestLink.hasAttribute('data-original-href')) {
    manifestLink.setAttribute('href', manifestLink.getAttribute('data-original-href') || '/manifest.webmanifest')
  }
}
