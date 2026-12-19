import { useState } from 'react'
import { motion } from 'framer-motion'
import {
  ArrowUpRight,
  CellSignalFull,
  Lightning,
  Hourglass,
  Check,
} from '@phosphor-icons/react'
import SEOHead from '../components/layout/SEOHead'
import { DATA_FAST_URL, DATA_SLOW_URL } from '../lib/externalLinks'
import { FAST_PRICES, SLOW_PRICES, NETWORKS, PRICES_CHECKED, type Network } from '../lib/dataBundles'

const cedi = (n: number) => `GH₵${n.toFixed(2)}`

const fastFacts = [
  'Delivered in 1–5 minutes',
  'Pay with Mobile Money',
  'Open 24/7',
  'Refunded automatically if an order fails',
]

export default function BuyData() {
  const [network, setNetwork] = useState<Network>('MTN')
  const fast = FAST_PRICES[network]
  const slow = SLOW_PRICES[network] ?? []
  const hasSlow = slow.length > 0
  const slowBySize = new Map(slow.map(b => [b.size, b.price]))
  const cheapest = Math.min(...NETWORKS.flatMap(n => FAST_PRICES[n].map(b => b.price)))

  return (
    <div className="px-4 pt-6 pb-28 sm:pb-16">
      <SEOHead
        title="Buy data bundles"
        description="MTN, Telecel and AirtelTigo data bundles. Delivered in minutes, paid with Mobile Money."
      />
      <div className="max-w-3xl mx-auto">
        <header className="mb-6">
          <span className="w-11 h-11 rounded-2xl bg-brand-400 text-white flex items-center justify-center mb-4">
            <CellSignalFull size={22} weight="bold" />
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold tracking-tight text-dark-900 dark:text-white">
            Buy data
          </h1>
          <p className="mt-2 text-[15px] text-dark-800/65 dark:text-white/60 max-w-md">
            Bundles for MTN, Telecel and AirtelTigo. Pick a lane, top up, then come back and shop.
          </p>
        </header>

        {/* The two lanes */}
        <div className="grid sm:grid-cols-2 gap-3">
          <motion.a
            href={DATA_FAST_URL}
            target="_blank"
            rel="noopener noreferrer"
            whileTap={{ scale: 0.98 }}
            className="group relative flex flex-col rounded-3xl bg-dark-900 text-white p-5 overflow-hidden"
          >
            <span aria-hidden className="absolute -top-16 -right-16 w-48 h-48 rounded-full bg-brand-400/25 blur-3xl" />
            <span className="relative inline-flex items-center gap-1.5 self-start rounded-full bg-brand-400 text-dark-900 px-2.5 py-1 text-xs font-semibold">
              <Lightning size={13} weight="fill" /> Fast lane
            </span>
            <span className="relative mt-4 font-display text-xl font-bold">Cyrus DataHub</span>
            <span className="relative mt-0.5 text-sm text-white/60">From {cedi(cheapest)} for 1GB</span>
            <ul className="relative mt-4 space-y-2">
              {fastFacts.map(f => (
                <li key={f} className="flex items-center gap-2 text-sm text-white/85">
                  <Check size={15} weight="bold" className="text-brand-400 flex-shrink-0" /> {f}
                </li>
              ))}
            </ul>
            <span className="relative mt-5 inline-flex items-center justify-center gap-1.5 rounded-full bg-white text-dark-900 font-semibold text-sm h-11 group-hover:bg-brand-50 transition-colors">
              Open fast lane <ArrowUpRight size={15} weight="bold" />
            </span>
            <span className="sr-only">(opens in a new tab)</span>
          </motion.a>

          <motion.a
            href={DATA_SLOW_URL}
            target="_blank"
            rel="noopener noreferrer"
            whileTap={{ scale: 0.98 }}
            className="group flex flex-col rounded-3xl bg-white dark:bg-dark-800 border border-dark-800/10 dark:border-white/10 p-5"
          >
            <span className="inline-flex items-center gap-1.5 self-start rounded-full bg-dark-800/[0.06] dark:bg-white/10 text-dark-800 dark:text-white/85 px-2.5 py-1 text-xs font-semibold">
              <Hourglass size={13} weight="fill" /> Slow lane
            </span>
            <span className="mt-4 font-display text-xl font-bold text-dark-900 dark:text-white">Our first data shop</span>
            <span className="mt-0.5 text-sm text-dark-800/60 dark:text-white/55">On Prodigimart</span>
            <p className="mt-4 text-sm text-dark-800/75 dark:text-white/70">
              Another way to buy. Delivery takes longer than the fast lane.
            </p>
            <span className="mt-auto pt-5">
              <span className="inline-flex w-full items-center justify-center gap-1.5 rounded-full border border-dark-800/15 dark:border-white/15 text-dark-900 dark:text-white font-semibold text-sm h-11 group-hover:border-dark-800/35 dark:group-hover:border-white/35 transition-colors">
                Open slow lane <ArrowUpRight size={15} weight="bold" />
              </span>
            </span>
            <span className="sr-only">(opens in a new tab)</span>
          </motion.a>
        </div>

        {/* Price preview */}
        <section className="mt-10" aria-labelledby="prices-heading">
          <div className="flex items-end justify-between gap-3 mb-3">
            <h2 id="prices-heading" className="font-display text-xl font-bold text-dark-900 dark:text-white">
              Prices at a glance
            </h2>
          </div>

          <div role="tablist" aria-label="Network" className="grid grid-cols-3 gap-1 p-1 rounded-full bg-dark-800/[0.06] dark:bg-white/[0.07] mb-3">
            {NETWORKS.map(n => {
              const on = n === network
              return (
                <button
                  key={n}
                  role="tab"
                  aria-selected={on}
                  onClick={() => setNetwork(n)}
                  className={`relative h-10 rounded-full text-sm font-semibold transition-colors ${on ? 'text-dark-900 dark:text-white' : 'text-dark-800/55 dark:text-white/55'}`}
                >
                  {on && (
                    <motion.span
                      layoutId="network-thumb"
                      className="absolute inset-0 rounded-full bg-white dark:bg-dark-700 shadow-sm"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    />
                  )}
                  <span className="relative">{n}</span>
                </button>
              )
            })}
          </div>

          <div className="rounded-3xl bg-white dark:bg-dark-800 border border-dark-800/10 dark:border-white/10 overflow-hidden">
            <div className={`grid ${hasSlow ? 'grid-cols-3' : 'grid-cols-2'} px-5 py-2.5 text-xs font-medium text-dark-800/55 dark:text-white/50 border-b border-dark-800/[0.08] dark:border-white/[0.08]`}>
              <span>Bundle</span>
              <span className="text-right">Fast lane</span>
              {hasSlow && <span className="text-right">Slow lane</span>}
            </div>
            <ul>
              {fast.map(b => {
                const s = slowBySize.get(b.size)
                return (
                  <li
                    key={b.size}
                    className={`grid ${hasSlow ? 'grid-cols-3' : 'grid-cols-2'} items-center px-5 h-12 border-b last:border-b-0 border-dark-800/[0.06] dark:border-white/[0.06]`}
                  >
                    <span className="font-semibold text-dark-900 dark:text-white">{b.size}</span>
                    <span className="text-right tabular-nums text-dark-900 dark:text-white">{cedi(b.price)}</span>
                    {hasSlow && (
                      <span className="text-right tabular-nums text-dark-800/70 dark:text-white/65">{s != null ? cedi(s) : '–'}</span>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>

          <p className="mt-3 text-xs text-dark-800/55 dark:text-white/50">
            Prices checked on {PRICES_CHECKED}. The shop shows the final price before you pay.
          </p>

          <a
            href={DATA_FAST_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 flex items-center justify-center gap-1.5 rounded-full bg-brand-400 hover:bg-brand-500 text-white font-semibold h-12 transition-colors"
          >
            Buy {network} data on the fast lane <ArrowUpRight size={16} weight="bold" />
            <span className="sr-only">(opens in a new tab)</span>
          </a>
        </section>
      </div>
    </div>
  )
}
