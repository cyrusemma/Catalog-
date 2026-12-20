/**
 * Platform admins can run a client's store for them ("Manage" in Stores).
 * While a store is being managed, the admin and merchant screens act on that
 * store exactly as they would for its owner.
 */
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

export interface ManagedStore {
  id: string
  name: string
  slug: string
  /** True when it's the admin's own shop rather than a client's. */
  own?: boolean
}

interface ManagedStoreState {
  store: ManagedStore | null
  start: (store: ManagedStore) => void
  stop: () => void
}

export const useManagedStore = create<ManagedStoreState>()(
  persist(
    set => ({
      store: null,
      start: store => set({ store }),
      stop: () => set({ store: null }),
    }),
    { name: 'catalog-admin-managing-store' },
  ),
)
