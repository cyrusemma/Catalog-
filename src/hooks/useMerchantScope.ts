import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useManagedStore } from '../store/managedStoreStore'

/**
 * Which store the merchant screens (/merchant/*) work on: the signed-in
 * user's own store, or, for a platform admin, the client store they chose to
 * manage. An admin who picked nothing gets their own shop, if they have one.
 * `key` is stable per scope for react-query keys.
 */
export function useMerchantScope() {
  const managed = useManagedStore(s => s.store)
  const [user, setUser] = useState<{ id: string; admin: boolean } | null>(null)
  const [noStore, setNoStore] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user
      setUser(u ? { id: u.id, admin: u.app_metadata?.role === 'admin' } : null)
    })
  }, [])

  const adminId = user?.admin ? user.id : null
  useEffect(() => {
    if (!adminId || managed) return
    let cancelled = false
    supabase.from('stores').select('id, name, slug').eq('owner_id', adminId).order('created_at').limit(1).then(({ data }) => {
      if (cancelled) return
      const own = data?.[0]
      if (own) useManagedStore.getState().start({ ...own, own: true })
      else setNoStore(true)
    })
    return () => { cancelled = true }
  }, [adminId, managed])

  const managedId = user?.admin ? managed?.id ?? null : null
  return {
    userId: user?.id ?? null,
    managedId,
    /** A platform admin with no shop of their own who hasn't picked a client's. */
    adminWithoutStore: noStore && !managedId,
    key: managedId ? `store:${managedId}` : user && !user.admin ? `owner:${user.id}` : null,
    /** Applies the right filter to a `stores` query. */
    scope<Q>(query: Q): Q {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const q = query as any
      return managedId ? q.eq('id', managedId) : q.eq('owner_id', user!.id)
    },
  }
}
