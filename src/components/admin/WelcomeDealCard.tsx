import { useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { Gift, Loader2 } from 'lucide-react'
import { toast } from 'sonner'
import { supabase } from '../../lib/supabase'
import { fetchWelcomeDeal, WELCOME_CODE } from '../../lib/welcomeDeal'

/**
 * Admin control for the welcome deal offered to customers who opt in to
 * deals and new-arrival alerts. It is a normal marketplace discount with the
 * code WELCOME, so it also shows up (and can be edited) under Discounts.
 */
export default function WelcomeDealCard() {
  const qc = useQueryClient()
  const { data: deal, isLoading } = useQuery({
    queryKey: ['welcome-deal-admin'],
    queryFn: () => fetchWelcomeDeal(true),
  })
  const [percent, setPercent] = useState('10')
  const [saving, setSaving] = useState(false)

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['welcome-deal-admin'] })
    qc.invalidateQueries({ queryKey: ['welcome-deal'] })
    qc.invalidateQueries({ queryKey: ['admin-discounts'] })
  }

  const create = async () => {
    const value = Number(percent)
    if (!(value > 0 && value <= 90)) {
      toast.error('Enter a percentage between 1 and 90.')
      return
    }
    setSaving(true)
    const { error } = await supabase.from('discounts').insert({
      store_id: null,
      code: WELCOME_CODE,
      type: 'storewide',
      target_id: null,
      discount_type: 'percentage',
      value,
      min_order_amount: 0,
      active: true,
    })
    setSaving(false)
    if (error) return toast.error(`Could not create the deal: ${error.message}`)
    toast.success(`Welcome deal is on: ${value}% off with ${WELCOME_CODE}`)
    refresh()
  }

  const setActive = async (active: boolean) => {
    if (!deal) return
    setSaving(true)
    const { error } = await supabase.from('discounts').update({ active }).eq('id', deal.id)
    setSaving(false)
    if (error) return toast.error(error.message)
    toast.success(active ? 'Welcome deal turned on' : 'Welcome deal paused')
    refresh()
  }

  return (
    <section className="bg-white dark:bg-dark-800 rounded-3xl p-4 sm:p-5 border border-cream-200 dark:border-white/10 flex flex-col sm:flex-row sm:items-center gap-4">
      <div className="w-11 h-11 rounded-2xl bg-brand-400/10 text-brand-500 flex items-center justify-center flex-shrink-0">
        <Gift size={22} />
      </div>
      <div className="flex-1 min-w-0">
        <h2 className="font-semibold text-dark-800 dark:text-white">Welcome deal</h2>
        <p className="text-sm text-dark-800/60 dark:text-white/50 mt-0.5">
          {isLoading
            ? 'Checking…'
            : deal
            ? deal.active
              ? `On. Customers who turn on alerts get ${deal.label} with code ${deal.code}. The sign-up form mentions it too.`
              : `Paused. Code ${deal.code} (${deal.label}) isn't being offered or accepted.`
            : 'Off. Offer a discount to customers who sign up for deals and turn on alerts. Edit it later under Discounts.'}
        </p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        {!isLoading && !deal && (
          <>
            <label className="flex items-center gap-1.5 text-sm text-dark-800 dark:text-white">
              <input
                type="number"
                min={1}
                max={90}
                value={percent}
                onChange={e => setPercent(e.target.value)}
                className="w-16 rounded-xl border border-gray-200 bg-white px-2.5 py-2 text-sm text-gray-900"
                aria-label="Discount percentage"
              />
              % off
            </label>
            <button
              type="button"
              onClick={create}
              disabled={saving}
              className="rounded-xl bg-brand-400 hover:bg-brand-500 disabled:opacity-50 px-4 py-2 text-sm font-semibold text-white"
            >
              {saving ? <Loader2 size={16} className="animate-spin" /> : 'Turn on'}
            </button>
          </>
        )}
        {deal && (
          <button
            type="button"
            onClick={() => setActive(!deal.active)}
            disabled={saving}
            className={`rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-50 ${
              deal.active ? 'border border-gray-200 bg-white text-gray-700 hover:bg-gray-50' : 'bg-brand-400 hover:bg-brand-500 text-white'
            }`}
          >
            {saving ? <Loader2 size={16} className="animate-spin" /> : deal.active ? 'Pause' : 'Turn on'}
          </button>
        )}
      </div>
    </section>
  )
}
