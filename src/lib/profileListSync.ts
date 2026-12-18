/**
 * Keeps a local list store (cart, wishlist) in step with a JSON column on the
 * signed-in user's `profiles` row, so the list follows the person across devices.
 *
 * Rules:
 * - The cloud copy is the truth. It is read fresh from the database (never
 *   from a cached profile) whenever a user's session starts on this device.
 * - A guest list is merged into the cloud copy only when someone signs in
 *   during this visit after shopping signed out.
 * - Signing out empties the list on this device, so one person's items can't
 *   be mistaken for a guest list and merged back in later.
 * - Local changes are written after a short pause; a failed write is retried
 *   on the next change or when the connection comes back.
 * - When the tab becomes visible again, the cloud copy is re-read so changes
 *   made on another device or tab show up (unless a local write is pending).
 */
import { useEffect, useRef } from 'react'
import { supabase } from './supabase'
import { useCustomerSession } from '../hooks/useCustomerSession'

interface ListState<T> {
  items: T[]
  setItems: (items: T[]) => void
}

interface ListStore<T> {
  getState(): ListState<T>
  subscribe(listener: (state: ListState<T>, prev: ListState<T>) => void): () => void
}

interface Options<T> {
  /** Column on `profiles` holding the JSON array. */
  column: 'cart' | 'wishlist'
  /** localStorage key recording which user the local list belongs to. */
  ownerKey: string
  store: ListStore<T>
  /** Combine the cloud list with a guest list at sign-in. */
  mergeGuest: (cloud: T[], guest: T[]) => T[]
}

const WRITE_DELAY_MS = 400

export function useProfileListSync<T>({ column, ownerKey, store, mergeGuest }: Options<T>) {
  const { user, loading } = useCustomerSession()
  const userId = user?.id ?? null

  const prevUserId = useRef<string | null | undefined>(undefined)
  const signedInThisVisit = useRef(false)
  const readyFor = useRef<string | null>(null)
  const applyingCloud = useRef(false)
  const writeTimer = useRef<number | undefined>(undefined)
  const version = useRef(0)
  const dirty = useRef(false)

  const applyCloud = (items: T[]) => {
    // zustand notifies subscribers synchronously, so this flag covers the set
    applyingCloud.current = true
    try {
      store.getState().setItems(items)
    } finally {
      applyingCloud.current = false
    }
  }

  const readCloud = async (uid: string): Promise<T[] | null> => {
    const { data, error } = await supabase.from('profiles').select(column).eq('id', uid).maybeSingle()
    if (error) return null
    const value = (data as Record<string, unknown> | null)?.[column]
    return Array.isArray(value) ? (value as T[]) : []
  }

  const scheduleWrite = (uid: string) => {
    dirty.current = true
    const myVersion = ++version.current
    window.clearTimeout(writeTimer.current)
    writeTimer.current = window.setTimeout(async () => {
      if (readyFor.current !== uid) return
      const items = store.getState().items
      const { error } = await supabase.from('profiles').update({ [column]: items }).eq('id', uid)
      if (error) {
        console.warn(`[sync] saving ${column} failed, will retry:`, error.message)
        return
      }
      if (version.current === myVersion) dirty.current = false
    }, WRITE_DELAY_MS)
  }

  // Session start / sign-out
  useEffect(() => {
    if (loading) return

    const prev = prevUserId.current
    prevUserId.current = userId

    if (!userId) {
      readyFor.current = null
      window.clearTimeout(writeTimer.current)
      dirty.current = false
      if (prev) {
        // Signed out on this device: don't leave this person's list behind.
        applyCloud([])
        localStorage.removeItem(ownerKey)
      }
      return
    }

    if (prev === null) signedInThisVisit.current = true
    if (readyFor.current === userId) return

    let cancelled = false
    ;(async () => {
      const cloud = await readCloud(userId)
      // If the cloud can't be read, leave the local list alone and don't write,
      // so a network blip can never wipe the saved copy.
      if (cancelled || cloud === null) return

      const local = store.getState().items
      const owner = localStorage.getItem(ownerKey)
      const isGuestList = local.length > 0 && !owner && signedInThisVisit.current

      const next = isGuestList ? mergeGuest(cloud, local) : cloud
      applyCloud(next)
      localStorage.setItem(ownerKey, userId)
      signedInThisVisit.current = false
      readyFor.current = userId
      if (isGuestList) scheduleWrite(userId)
    })()

    return () => { cancelled = true }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, loading])

  // Local change -> cloud
  useEffect(() => {
    if (!userId) return
    return store.subscribe((state, prev) => {
      if (applyingCloud.current || readyFor.current !== userId) return
      if (state.items === prev.items) return
      scheduleWrite(userId)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId])

  // Coming back to the tab -> pick up changes from other devices; back online -> retry
  useEffect(() => {
    if (!userId) return

    const refresh = async () => {
      if (document.visibilityState !== 'visible') return
      if (readyFor.current !== userId || dirty.current) return
      const cloud = await readCloud(userId)
      if (cloud === null || dirty.current || readyFor.current !== userId) return
      if (JSON.stringify(cloud) !== JSON.stringify(store.getState().items)) applyCloud(cloud)
    }
    const retry = () => { if (dirty.current) scheduleWrite(userId) }

    document.addEventListener('visibilitychange', refresh)
    window.addEventListener('focus', refresh)
    window.addEventListener('online', retry)
    return () => {
      document.removeEventListener('visibilitychange', refresh)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('online', retry)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId])
}
