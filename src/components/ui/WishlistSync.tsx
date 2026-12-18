import { useProfileListSync } from '../../lib/profileListSync'
import { useWishlistStore } from '../../store/wishlistStore'
import type { Product } from '../../types'

function mergeGuestWishlist(cloud: Product[], guest: Product[]): Product[] {
  const merged = new Map<string, Product>()
  cloud.forEach(p => p?.id && merged.set(p.id, p))
  guest.forEach(p => p?.id && !merged.has(p.id) && merged.set(p.id, p))
  return Array.from(merged.values())
}

export default function WishlistSync() {
  useProfileListSync<Product>({
    column: 'wishlist',
    ownerKey: 'catalog-wishlist-owner',
    store: useWishlistStore,
    mergeGuest: mergeGuestWishlist,
  })
  return null
}
