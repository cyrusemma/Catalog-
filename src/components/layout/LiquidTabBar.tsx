/**
 * LiquidTabBar: the floating glass tab bar used on phones.
 *
 * Tap a tab to go there. Or press anywhere on the bar and slide: a clear glass
 * lens lifts up, follows your finger across the icons, stretches with your
 * speed, and springs onto the tab you let go on.
 */
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
  useVelocity,
  type AnimationPlaybackControls,
} from 'framer-motion'
import type { Icon as PhosphorIcon } from '@phosphor-icons/react'
import { useRefraction } from '../../hooks/useRefraction'

export type LiquidTab = {
  key: string
  to: string
  label: string
  Icon: PhosphorIcon
  badge?: number
  /** Return false to stop the navigation (for example to ask the shopper to sign in). */
  onSelect?: () => boolean
}

type Props = {
  tabs: LiquidTab[]
  /** Index of the current tab, or -1 when the page isn't one of the tabs. */
  activeIndex: number
  onNavigate: (to: string) => void
  label?: string
}

const PAD = 4 // px between the bar's edge and the lens
const DRAG_START = 6 // px of travel before a press becomes a drag
const SETTLE = { type: 'spring', stiffness: 420, damping: 26, mass: 0.9 } as const

const clamp = (v: number, min: number, max: number) => Math.min(max, Math.max(min, v))

export default function LiquidTabBar({ tabs, activeIndex, onNavigate, label = 'Main' }: Props) {
  const reduceMotion = useReducedMotion()
  const barRef = useRef<HTMLDivElement>(null)
  const [tabW, setTabW] = useState(0)
  const [pressed, setPressed] = useState(false)
  const [hoverIndex, setHoverIndex] = useState(activeIndex)

  useRefraction(barRef, { bezel: 16, blur: 12 })

  // Lens position and shape
  const x = useMotionValue(0)
  const liftTarget = useMotionValue(0)
  const lift = useSpring(liftTarget, { stiffness: 520, damping: 30 })
  const velocity = useVelocity(x)
  const stretchRaw = useTransform(velocity, v => (reduceMotion ? 0 : clamp(Math.abs(v) / 2600, 0, 0.32)))
  const stretch = useSpring(stretchRaw, { stiffness: 380, damping: 18 })
  const scaleX = useTransform([lift, stretch], ([l, s]: number[]) => 1 + l * 0.16 + s)
  const scaleY = useTransform([lift, stretch], ([l, s]: number[]) => 1 + l * 0.2 - s * 0.4)
  const restOpacity = useTransform(lift, [0, 1], [1, 0])
  const lensOpacity = useTransform(lift, [0, 0.35, 1], [0, 0.85, 1])

  const anim = useRef<AnimationPlaybackControls | null>(null)
  const moveTo = useCallback((index: number) => {
    anim.current?.stop()
    const target = index * tabW
    if (reduceMotion) x.set(target)
    else anim.current = animate(x, target, SETTLE)
  }, [tabW, x, reduceMotion])

  // Measure tab width
  useLayoutEffect(() => {
    const bar = barRef.current
    if (!bar) return
    const measure = () => setTabW((bar.clientWidth - PAD * 2) / tabs.length)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(bar)
    return () => ro.disconnect()
  }, [tabs.length])

  // Follow the route
  const activeRef = useRef(activeIndex)
  activeRef.current = activeIndex
  const firstPlace = useRef(true)
  useEffect(() => {
    if (!tabW || pressed) return
    setHoverIndex(activeIndex)
    if (activeIndex < 0) return
    if (firstPlace.current) {
      x.set(activeIndex * tabW)
      firstPlace.current = false
    } else {
      moveTo(activeIndex)
    }
  }, [activeIndex, tabW, pressed, moveTo, x])

  // Gesture
  const gesture = useRef({ id: -1, startX: 0, dragging: false, index: -1, suppressClick: false })

  const indexAt = (clientX: number) => {
    const rect = barRef.current!.getBoundingClientRect()
    return clamp(Math.floor((clientX - rect.left - PAD) / tabW), 0, tabs.length - 1)
  }

  const tick = (index: number) => {
    if (index !== gesture.current.index) {
      gesture.current.index = index
      setHoverIndex(index)
      navigator.vibrate?.(6)
    }
  }

  const onPointerDown = (e: React.PointerEvent) => {
    if (!tabW || (e.pointerType === 'mouse' && e.button !== 0)) return
    const index = indexAt(e.clientX)
    gesture.current = { id: e.pointerId, startX: e.clientX, dragging: false, index, suppressClick: false }
    setHoverIndex(index)
    setPressed(true)
    liftTarget.set(1)
    moveTo(index)
  }

  const onPointerMove = (e: React.PointerEvent) => {
    const g = gesture.current
    if (e.pointerId !== g.id) return
    if (!g.dragging) {
      if (Math.abs(e.clientX - g.startX) < DRAG_START) return
      g.dragging = true
      anim.current?.stop()
      barRef.current?.setPointerCapture(e.pointerId)
    }
    const rect = barRef.current!.getBoundingClientRect()
    const max = (tabs.length - 1) * tabW
    let target = e.clientX - rect.left - PAD - tabW / 2
    // Rubber band past the ends
    if (target < 0) target = target * 0.3
    else if (target > max) target = max + (target - max) * 0.3
    x.set(target)
    tick(clamp(Math.round(target / tabW), 0, tabs.length - 1))
  }

  const release = (e: React.PointerEvent, cancelled: boolean) => {
    const g = gesture.current
    if (e.pointerId !== g.id) return
    g.id = -1
    setPressed(false)
    liftTarget.set(0)

    if (g.dragging) {
      // The click after a drag must not also open the tab under the finger.
      g.suppressClick = true
      setTimeout(() => { gesture.current.suppressClick = false }, 0)
      const tab = tabs[g.index]
      if (!cancelled && tab && g.index !== activeRef.current && tab.onSelect?.() !== false) {
        moveTo(g.index)
        onNavigate(tab.to)
        return
      }
      moveTo(Math.max(0, activeRef.current))
      setHoverIndex(activeRef.current)
      return
    }

    // A tap: the link's click does the navigating. If it doesn't happen
    // (sign-in needed, or cancelled), slide back to the current tab.
    const tapped = g.index
    setTimeout(() => {
      if (activeRef.current !== tapped || cancelled) {
        setHoverIndex(activeRef.current)
        if (activeRef.current >= 0) moveTo(activeRef.current)
      }
    }, 160)
  }

  const showLens = activeIndex >= 0 || pressed
  const highlight = pressed ? hoverIndex : activeIndex

  return (
    <nav
      aria-label={label}
      className="sm:hidden fixed bottom-2 pb-[env(safe-area-inset-bottom,0px)] left-[calc(0.75rem+env(safe-area-inset-left,0px))] right-[calc(0.75rem+env(safe-area-inset-right,0px))] z-50 pointer-events-none"
    >
      <div
        ref={barRef}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={e => release(e, false)}
        onPointerCancel={e => release(e, true)}
        className="liquid-bar relative max-w-[420px] mx-auto h-[62px] rounded-full pointer-events-auto flex select-none touch-none"
        style={{ padding: PAD }}
      >
        {/* Resting pill under the current tab */}
        <motion.div
          aria-hidden
          className="liquid-pill absolute rounded-full pointer-events-none"
          style={{
            top: PAD, bottom: PAD, left: PAD, width: tabW,
            x, scaleX, scaleY,
            opacity: showLens ? restOpacity : 0,
          }}
        />

        {tabs.map((tab, i) => {
          const on = i === highlight
          return (
            <Link
              key={tab.key}
              to={tab.to}
              draggable={false}
              aria-current={i === activeIndex ? 'page' : undefined}
              onClick={e => {
                if (gesture.current.suppressClick || tab.onSelect?.() === false) e.preventDefault()
              }}
              className="relative z-10 flex-1 flex flex-col items-center justify-center gap-0.5 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-brand-400/60 [-webkit-tap-highlight-color:transparent] [-webkit-touch-callout:none]"
            >
              <motion.span
                className="relative"
                animate={{ scale: pressed && on ? 1.14 : 1, y: pressed && on ? -1 : 0 }}
                transition={reduceMotion ? { duration: 0 } : { type: 'spring', stiffness: 500, damping: 22 }}
              >
                <tab.Icon
                  size={23}
                  weight={on ? 'fill' : 'regular'}
                  className={`transition-colors duration-200 ${on ? 'text-brand-500 dark:text-brand-400' : 'text-dark-900/75 dark:text-white/80'}`}
                />
                {!!tab.badge && tab.badge > 0 && (
                  <span className="absolute -top-1 -right-2 min-w-[16px] h-4 px-1 bg-brand-500 text-white text-[10px] font-semibold leading-none rounded-full flex items-center justify-center ring-2 ring-white/80 dark:ring-dark-900/80">
                    {tab.badge > 9 ? '9+' : tab.badge}
                  </span>
                )}
              </motion.span>
              <span
                className={`text-[11px] leading-none font-medium transition-colors duration-200 ${on ? 'text-brand-600 dark:text-brand-400' : 'text-dark-900/70 dark:text-white/70'}`}
              >
                {tab.label}
              </span>
            </Link>
          )
        })}

        {/* The lifted glass lens, above the icons so they pass under it */}
        <motion.div
          aria-hidden
          className="liquid-lens absolute z-20 rounded-full pointer-events-none"
          style={{
            top: PAD, bottom: PAD, left: PAD, width: tabW,
            x, scaleX, scaleY,
            opacity: lensOpacity,
          }}
        />
      </div>
    </nav>
  )
}
