import { useLocation, useNavigate } from 'react-router-dom'
import { House, Storefront, UserCircle, ShoppingCart, Heart } from '@phosphor-icons/react'
import { useCartStore } from '../../store/cartStore'
import { useWishlistStore } from '../../store/wishlistStore'
import { useCustomerSession } from '../../hooks/useCustomerSession'
import { useSignInStore } from '../../store/signInStore'
import LiquidTabBar, { type LiquidTab } from './LiquidTabBar'

export default function BottomNav() {
  const location = useLocation()
  const navigate = useNavigate()
  const totalItems = useCartStore(s => s.totalItems())
  const wishlistCount = useWishlistStore(s => s.count())
  const { isLoggedIn } = useCustomerSession()
  const openSignIn = useSignInStore(s => s.openModal)

  const tabs: LiquidTab[] = [
    { key: 'home', to: '/', label: 'Home', Icon: House },
    { key: 'shop', to: '/shop', label: 'Shop', Icon: Storefront },
    { key: 'saved', to: '/wishlist', label: 'Saved', Icon: Heart, badge: wishlistCount },
    { key: 'cart', to: '/cart', label: 'Cart', Icon: ShoppingCart, badge: totalItems },
    {
      key: 'account', to: '/account', label: 'Account', Icon: UserCircle,
      onSelect: () => {
        if (isLoggedIn) return true
        openSignIn('Sign in to view your account.', '/account')
        return false
      },
    },
  ]

  // Home only matches exactly, so it isn't highlighted on nested pages
  const activeIndex = tabs.findIndex(t =>
    t.to === '/' ? location.pathname === '/' : location.pathname.startsWith(t.to),
  )

  return <LiquidTabBar tabs={tabs} activeIndex={activeIndex} onNavigate={to => navigate(to)} />
}
