/**
 * Supabase returns at most 1,000 rows per request (the project's "max rows"
 * setting), and it does so silently. Dashboards that add up every order or
 * visit must page through the results instead, or totals stop at 1,000.
 *
 * `build` must return a fresh query each time it is called, because a query
 * builder can only be awaited once.
 */
const PAGE_SIZE = 1000

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type RangeableQuery = { range: (from: number, to: number) => PromiseLike<{ data: any[] | null; error: { message: string } | null }> }

export async function fetchAllRows<T>(build: () => RangeableQuery, maxRows = 100_000): Promise<T[]> {
  const rows: T[] = []
  for (let from = 0; from < maxRows; from += PAGE_SIZE) {
    const { data, error } = await build().range(from, from + PAGE_SIZE - 1)
    if (error) throw new Error(error.message)
    if (!data || data.length === 0) break
    rows.push(...(data as T[]))
    if (data.length < PAGE_SIZE) break
  }
  return rows
}

/** Order statuses that count as money actually coming in. Pending orders
 *  are WhatsApp requests nobody has confirmed yet, so they are left out. */
export const REVENUE_STATUSES = ['confirmed', 'processing', 'shipped', 'delivered'] as const

export function isRevenueStatus(status: string | null | undefined): boolean {
  return (REVENUE_STATUSES as readonly string[]).includes(status ?? '')
}
