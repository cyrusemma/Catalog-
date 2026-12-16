import DOMPurify from 'dompurify'

// Rich-text content (product descriptions, blog posts, CMS pages) comes from
// the database and can be written by merchants, so it must be cleaned before
// it is rendered with dangerouslySetInnerHTML. This strips scripts, inline
// event handlers (onerror, onclick, ...) and javascript: URLs while keeping
// the formatting the Quill editor produces.

const ALLOWED_IFRAME_HOSTS = [
  'www.youtube.com',
  'youtube.com',
  'www.youtube-nocookie.com',
  'player.vimeo.com',
]

let hooksInstalled = false

function installHooks() {
  if (hooksInstalled) return
  hooksInstalled = true

  DOMPurify.addHook('uponSanitizeElement', (node, data) => {
    // Only keep video embeds from trusted hosts.
    if (data.tagName === 'iframe') {
      const src = (node as Element).getAttribute('src') ?? ''
      let host = ''
      try {
        host = new URL(src, window.location.href).hostname
      } catch {
        /* invalid URL: removed below */
      }
      if (!ALLOWED_IFRAME_HOSTS.includes(host)) {
        node.parentNode?.removeChild(node)
      }
    }
  })

  DOMPurify.addHook('afterSanitizeAttributes', (node) => {
    // Links that open a new tab must not get access to window.opener.
    if (node.tagName === 'A' && node.getAttribute('target') === '_blank') {
      node.setAttribute('rel', 'noopener noreferrer')
    }
  })
}

export function sanitizeHtml(html: string | null | undefined): string {
  if (!html) return ''
  installHooks()
  return DOMPurify.sanitize(html, {
    ADD_TAGS: ['iframe'],
    ADD_ATTR: ['target', 'allow', 'allowfullscreen', 'frameborder'],
    FORBID_TAGS: ['style', 'form', 'input', 'button', 'textarea', 'select'],
  })
}
