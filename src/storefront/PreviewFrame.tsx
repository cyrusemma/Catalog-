/**
 * Renders children inside an iframe (via a portal) so the preview's layout
 * responds to the frame's width, exactly like a real phone or laptop screen,
 * instead of to the editor window. The page's stylesheets and fonts are
 * mirrored into the frame, including ones added later.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { createPortal } from 'react-dom'

export default function PreviewFrame({ children, title, className }: { children: ReactNode; title: string; className?: string }) {
  const ref = useRef<HTMLIFrameElement>(null)
  const [body, setBody] = useState<HTMLElement | null>(null)

  useEffect(() => {
    const frame = ref.current
    if (!frame) return
    let observer: MutationObserver | undefined

    const setup = () => {
      const doc = frame.contentDocument
      if (!doc) return
      const copy = (node: Node) => {
        if (node instanceof HTMLLinkElement && node.rel === 'stylesheet') doc.head.appendChild(node.cloneNode(true))
        else if (node instanceof HTMLStyleElement) doc.head.appendChild(node.cloneNode(true))
      }
      document.head.querySelectorAll('link[rel="stylesheet"], style').forEach(copy)
      observer = new MutationObserver(muts => muts.forEach(m => m.addedNodes.forEach(copy)))
      observer.observe(document.head, { childList: true })
      doc.body.style.margin = '0'
      setBody(doc.body)
    }

    // Always wait for the srcDoc to load; before that the frame holds a
    // throwaway about:blank document.
    frame.addEventListener('load', setup, { once: true })
    return () => {
      frame.removeEventListener('load', setup)
      observer?.disconnect()
    }
  }, [])

  return (
    <>
      <iframe ref={ref} title={title} className={className} srcDoc="<!DOCTYPE html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'></head><body></body></html>" />
      {body && createPortal(children, body)}
    </>
  )
}
