import { useQuery } from '@tanstack/react-query'
import { supabase } from './supabase'

/**
 * The welcome deal is an ordinary marketplace discount (Admin → Discounts,
 * or the shortcut on the Subscribers page) whose code is WELCOME. When it
 * exists and is active, the sign-up checkbox and the alerts prompt offer it,
 * and customers see the code once they opt in. Delete or pause the code to
 * stop offering it; nothing else needs changing.
 */
export const WELCOME_CODE = 'WELCOME'

/** Set at sign-up when the customer ticks "send me deals"; read after their
 *  first sign-in (email confirmation can sit between the two). */
export const WANTS_DEALS_KEY = 'catalog-wants-deals'

export interface WelcomeDeal {
  id: string
  code: string
  /** e.g. "10% off" or "GH₵ 20 off" */
  label: string
  minOrder: number
  active: boolean
}

export function describeDeal(d: { discount_type: string; value: number | string }, currencySymbol = 'GH₵'): string {
  const v = Number(d.value)
  return d.discount_type === 'percentage' ? `${v}% off` : `${currencySymbol} ${v} off`
}

export async function fetchWelcomeDeal(includeInactive = false): Promise<WelcomeDeal | null> {
  let q = supabase
    .from('discounts')
    .select('id, code, discount_type, value, min_order_amount, active')
    .is('store_id', null)
    .ilike('code', WELCOME_CODE)
  if (!includeInactive) q = q.eq('active', true)
  const { data, error } = await q.limit(1).maybeSingle()
  if (error || !data) return null
  return {
    id: data.id,
    code: data.code,
    label: describeDeal(data),
    minOrder: Number(data.min_order_amount) || 0,
    active: !!data.active,
  }
}

/** The live welcome deal for shoppers, or null when none is running. */
export function useWelcomeDeal() {
  return useQuery({
    queryKey: ['welcome-deal'],
    queryFn: () => fetchWelcomeDeal(false),
    staleTime: 1000 * 60 * 10,
  })
}
