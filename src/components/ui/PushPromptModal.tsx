import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useLocation } from 'react-router-dom'
import { BellRing, X, Loader2, Check, Copy } from 'lucide-react'
import { useNotificationPreferences } from '../../hooks/useNotificationPreferences'
import { useCustomerSession } from '../../hooks/useCustomerSession'
import { useWelcomeDeal } from '../../lib/welcomeDeal'
import { formatPrice } from '../../lib/utils'

export const PUSH_PROMPT_DISMISSED_KEY = 'catalog-push-prompt-snoozed-at-v2'
const SNOOZE_PERIOD_MS = 7 * 24 * 60 * 60 * 1000 // 7 days

/**
 * Asks a signed-in customer to turn on deal and new-arrival alerts. Nothing
 * is switched on without their tap, and the browser asks them again. When a
 * welcome deal is running, it is offered here and the code is shown once
 * alerts are on.
 */
export default function PushPromptModal() {
  const { isLoggedIn, loading: sessionLoading } = useCustomerSession()
  const { pushSubscribed, pushWorking, pushError, supported, subscribe } = useNotificationPreferences()
  const { data: deal } = useWelcomeDeal()
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  // Shoppers only: never over the admin or seller dashboards.
  const onDashboard = pathname.startsWith('/admin') || pathname.startsWith('/merchant')
  const [done, setDone] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (onDashboard || sessionLoading || !isLoggedIn || !supported) return
    if (pushSubscribed === true) return

    const dismissedAt = localStorage.getItem(PUSH_PROMPT_DISMISSED_KEY)
    if (dismissedAt && Date.now() - Number(dismissedAt) < SNOOZE_PERIOD_MS) return

    const timer = setTimeout(() => setOpen(true), 2000)
    return () => clearTimeout(timer)
  }, [onDashboard, isLoggedIn, sessionLoading, supported, pushSubscribed])

  const snooze = () => {
    localStorage.setItem(PUSH_PROMPT_DISMISSED_KEY, String(Date.now()))
    setOpen(false)
  }

  const handleSubscribe = async () => {
    const ok = await subscribe()
    if (!ok) return
    localStorage.setItem(PUSH_PROMPT_DISMISSED_KEY, String(Date.now()))
    // With a deal running, stay open to show the code; otherwise we're done.
    if (deal) setDone(true)
    else setOpen(false)
  }

  const copyCode = async () => {
    if (!deal) return
    try {
      await navigator.clipboard.writeText(deal.code)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      /* clipboard can be blocked; the code is on screen anyway */
    }
  }

  return (
    <AnimatePresence>
      {open && !onDashboard && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center p-0 sm:p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-dark-900/50"
            onClick={done ? () => setOpen(false) : snooze}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="push-prompt-title"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="relative w-full max-w-sm bg-white dark:bg-dark-800 rounded-t-3xl sm:rounded-3xl shadow-2xl p-6 border border-cream-200 dark:border-white/10 z-10"
          >
            <button
              onClick={done ? () => setOpen(false) : snooze}
              className="absolute top-3.5 right-3.5 p-2 text-dark-800/40 hover:text-dark-800 dark:text-white/40 dark:hover:text-white rounded-full hover:bg-cream-100 dark:hover:bg-white/10"
              aria-label="Close"
            >
              <X size={18} />
            </button>

            {done && deal ? (
              <div className="text-center">
                <div className="w-12 h-12 mx-auto rounded-2xl bg-emerald-500/10 text-emerald-600 flex items-center justify-center mb-3">
                  <Check size={24} />
                </div>
                <h2 id="push-prompt-title" className="text-xl font-display font-bold text-dark-800 dark:text-white">
                  You're in
                </h2>
                <p className="text-sm text-dark-800/65 dark:text-white/60 mt-1.5">
                  Here's your {deal.label}. Enter it in your cart at checkout.
                </p>
                <button
                  type="button"
                  onClick={copyCode}
                  className="mt-4 w-full flex items-center justify-between gap-3 rounded-2xl border-2 border-dashed border-brand-400/50 bg-brand-400/5 px-4 py-3"
                >
                  <span className="font-mono text-lg font-bold tracking-wider text-dark-800 dark:text-white">{deal.code}</span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-brand-600 dark:text-brand-400">
                    {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? 'Copied' : 'Copy'}
                  </span>
                </button>
                {deal.minOrder > 0 && (
                  <p className="text-xs text-dark-800/50 dark:text-white/45 mt-2">On orders from {formatPrice(deal.minOrder)}.</p>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="mt-4 w-full bg-dark-800 dark:bg-white text-white dark:text-dark-900 font-semibold py-3 rounded-xl text-sm"
                >
                  Keep shopping
                </button>
              </div>
            ) : (
              <div>
                <div className="w-12 h-12 rounded-2xl bg-brand-400 text-white flex items-center justify-center mb-4">
                  <BellRing size={22} />
                </div>
                <h2 id="push-prompt-title" className="text-xl font-display font-bold text-dark-800 dark:text-white pr-8">
                  {deal ? `Get ${deal.label} your next order` : 'Get deals and new arrivals'}
                </h2>
                <p className="text-sm text-dark-800/65 dark:text-white/60 mt-1.5">
                  {deal
                    ? 'Turn on alerts for deals and new arrivals, and we’ll give you a welcome code straight away.'
                    : 'We’ll let you know when there’s a deal or something new drops. Nothing else.'}
                </p>

                {pushError && (
                  <p className="text-xs text-red-600 bg-red-50 dark:bg-red-500/10 border border-red-200 dark:border-red-900/30 p-2.5 rounded-xl mt-4">
                    {pushError}
                  </p>
                )}

                <button
                  type="button"
                  onClick={handleSubscribe}
                  disabled={pushWorking}
                  className="mt-5 w-full bg-brand-400 hover:bg-brand-500 disabled:opacity-50 text-white font-semibold py-3 rounded-xl flex items-center justify-center gap-2 text-sm"
                >
                  {pushWorking ? <Loader2 size={16} className="animate-spin" /> : <BellRing size={16} />}
                  {pushWorking ? 'Turning on…' : deal ? 'Turn on alerts and get my code' : 'Turn on alerts'}
                </button>
                <button
                  type="button"
                  onClick={snooze}
                  className="mt-1.5 w-full text-dark-800/55 dark:text-white/50 font-medium py-2.5 rounded-xl text-sm hover:bg-cream-100 dark:hover:bg-dark-700"
                >
                  Not now
                </button>
                <p className="text-[11px] text-dark-800/45 dark:text-white/35 text-center mt-2">
                  Your browser will ask to allow notifications. You can turn them off any time in Settings.
                </p>
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
