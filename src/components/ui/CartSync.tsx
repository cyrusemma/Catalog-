import { useProfileListSync } from '../../lib/profileListSync'
import { useCartStore, getCartItemKey } from '../../store/cartStore'
import type { CartItem } from '../../types'

/** Guest items join the saved cart; the same item/variant keeps the larger quantity. */
function mergeGuestCart(cloud: CartItem[], guest: CartItem[]): CartItem[] {
  const merged = new Map<string, CartItem>()
  cloud.forEach(item => merged.set(getCartItemKey(item), item))
  guest.forEach(item => {
    const key = getCartItemKey(item)
    const existing = merged.get(key)
    merged.set(key, existing ? { ...existing, quantity: Math.max(existing.quantity, item.quantity) } : item)
  })
  return Array.from(merged.values())
}

export default function CartSync() {
  useProfileListSync<CartItem>({
    column: 'cart',
    ownerKey: 'catalog-cart-owner',
    store: useCartStore,
    mergeGuest: mergeGuestCart,
  })
  return null
}
