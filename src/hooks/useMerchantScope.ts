import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useManagedStore } from '../store/managedStoreStore'

/**
 * Which store the merchant screens (/merchant/*) work on: the signed-in
 * user's own store, or, for a platform admin, the client store they chose to
 * manage. `key` is stable per scope for react-query keys.
 */
export function useMerchantScope() {
  const managed = useManagedStore(s => s.store)
  const [user, setUser] = useState<{ id: string; admin: boolean } | null>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      const u = data.session?.user
      setUser(u ? { id: u.id, admin: u.app_metadata?.role === 'admin' } : null)
      setReady(true)
    })
  }, [])

  const managedId = user?.admin ? managed?.id ?? null : null
  return {
    ready,
    userId: user?.id ?? null,
    managedId,
    /** A platform admin who hasn't picked a client store yet. */
    adminWithoutStore: ready && !!user?.admin && !managedId,
    key: managedId ? `store:${managedId}` : user ? `owner:${user.id}` : null,
    /** Applies the right filter to a `stores` query. */
    scope<Q>(query: Q): Q {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const q = query as any
      return managedId ? q.eq('id', managedId) : q.eq('owner_id', user!.id)
    },
  }
}
