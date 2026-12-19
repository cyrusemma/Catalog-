/**
 * StoreBottomNav — Merchant Storefront Bottom Navigation
 *
 * Replaces the global BottomNav when inside /s/:storeSlug. All primary nav links
 * stay scoped to this merchant's store. The cart (shared session) still works
 * globally. There is no "Shop" link that could accidentally go to the platform shop.
 */
import { useMemo } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { House, ShoppingCart, Heart, Storefront } from '@phosphor-icons/react'
import { useCartStore } from '../../store/cartStore'
import { useWishlistStore } from '../../store/wishlistStore'
import { useStoreContext } from '../../contexts/StoreContext'
import type { Icon as PhosphorIcon } from '@phosphor-icons/react'
import LiquidTabBar, { type LiquidTab } from '../layout/LiquidTabBar'

type NavItem = {
  getTo: (slug: string) => string
  label: string
  Icon: PhosphorIcon
  badgeKind?: 'cart' | 'wishlist'
  exact?: boolean
}

const items: NavItem[] = [
  { getTo: (slug) => `/s/${slug}`, label: 'Home', Icon: House, exact: true },
  { getTo: (slug) => `/s/${slug}#products`, label: 'Products', Icon: Storefront },
  { getTo: (slug) => `/s/${slug}/wishlist`, label: 'Saved', Icon: Heart, badgeKind: 'wishlist' },
  { getTo: (slug) => `/s/${slug}/cart`, label: 'Cart', Icon: ShoppingCart, badgeKind: 'cart' },
]

export default function StoreBottomNav() {
  const { storeSlug, storeId } = useStoreContext()
  const location = useLocation()
  const navigate = useNavigate()

  const allCartItems = useCartStore(s => s.items)
  const totalItems = useMemo(() => {
    if (storeId) {
      return allCartItems.filter(i => i.product.store_id === storeId).reduce((sum, i) => sum + i.quantity, 0)
    }
    return allCartItems.reduce((sum, i) => sum + i.quantity, 0)
  }, [allCartItems, storeId])

  const allWishlistItems = useWishlistStore(s => s.items)
  const wishlistCount = useMemo(() => {
    if (storeId) {
      return allWishlistItems.filter(p => p.store_id === storeId).length
    }
    return allWishlistItems.length
  }, [allWishlistItems, storeId])

  const tabs: LiquidTab[] = items.map(({ getTo, label, Icon, badgeKind }) => ({
    key: label,
    to: getTo(storeSlug),
    label,
    Icon,
    badge: badgeKind === 'cart' ? totalItems : badgeKind === 'wishlist' ? wishlistCount : 0,
  }))

  const activeIndex = items.findIndex(({ getTo, exact }) => {
    // Strip hash for active detection
    const toPath = getTo(storeSlug).split('#')[0]
    return exact
      ? location.pathname === toPath
      : location.pathname === toPath || location.pathname.startsWith(toPath + '/')
  })

  return <LiquidTabBar tabs={tabs} activeIndex={activeIndex} onNavigate={to => navigate(to)} label="Store" />
}
