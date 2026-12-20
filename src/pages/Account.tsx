import { useEffect, useState, useMemo } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  Bell,
  BellSlash,
  BellRinging,
  CircleNotch,
  EnvelopeSimple,
  CheckCircle,
  Storefront,
  ArrowSquareOut,
  Package,
  Heart,
  Eye,
  MapPin,
  Ticket,
  ClipboardText,
  UserPlus,
  MagnifyingGlass,
  X,
  CaretLeft,
  List,
  GearSix,
} from '@phosphor-icons/react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useCustomerSession } from '../hooks/useCustomerSession'
import { useNotificationPreferences } from '../hooks/useNotificationPreferences'
import { useManagedStore } from '../store/managedStoreStore'
import { useRecentStore } from '../store/recentStore'
import { useWishlistStore } from '../store/wishlistStore'
import { useCurrencyFormatter } from '../hooks/useCurrencyFormatter'
import ProductCard from '../components/ui/ProductCard'
import { toast } from 'sonner'
import CustomerOrders from './CustomerOrders'
import { SLUG_TO_TAB, tabPath, WorkspaceSwitcher, SectionList, SidebarBody } from './account/AccountParts'
import type { NavSection, TabId } from './account/AccountParts'

export default function Account() {
  const { isLoggedIn, user, profile, loading } = useCustomerSession()
  const { pushSubscribed, pushWorking, pushError, supported, toggle, subscribe } = useNotificationPreferences()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const formatPrice = useCurrencyFormatter()
  
  const [signedOut, setSignedOut] = useState(false)
  // The open section lives in the URL (/account, /account/orders, …) so the back button,
  // refresh and shared links all land in the right place.
  const { section } = useParams()
  const activeTab: TabId = SLUG_TO_TAB[section ?? ''] ?? 'overview'
  const setActiveTab = (id: TabId) => navigate(tabPath(id))
  const isAdmin = user?.app_metadata?.role === 'admin'
  const [showCreateWizard, setShowCreateWizard] = useState(false)
  const [slideMenuOpen, setSlideMenuOpen] = useState(false)

  // Address form fields
  const [phone, setPhone] = useState('')
  const [address, setAddress] = useState('')
  const [savingAddress, setSavingAddress] = useState(false)

  // Sync address fields when profile updates
  useEffect(() => {
    if (profile) {
      const savedLocal = localStorage.getItem(`catalog_address_${user?.id}`)
      const localData = savedLocal ? JSON.parse(savedLocal) : null
      setPhone(profile.phone || localData?.phone || '')
      setAddress(profile.address || localData?.address || '')
    }
  }, [profile, user?.id])

  // Unknown section in the URL -> account home
  useEffect(() => {
    if (section && !SLUG_TO_TAB[section]) navigate('/account', { replace: true })
  }, [section, navigate])

  // New section = start at the top
  useEffect(() => { window.scrollTo(0, 0) }, [activeTab])

  // Swipe in from the left edge to open the menu (phones); Esc closes it
  useEffect(() => {
    let startX = 0, startY = 0, tracking = false
    const down = (e: TouchEvent) => {
      const t = e.touches[0]
      tracking = t.clientX < 24
      startX = t.clientX; startY = t.clientY
    }
    const up = (e: TouchEvent) => {
      if (!tracking) return
      tracking = false
      const t = e.changedTouches[0]
      if (window.innerWidth < 1024 && t.clientX - startX > 70 && Math.abs(t.clientY - startY) < 50) setSlideMenuOpen(true)
    }
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') setSlideMenuOpen(false) }
    window.addEventListener('touchstart', down, { passive: true })
    window.addEventListener('touchend', up, { passive: true })
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('touchstart', down)
      window.removeEventListener('touchend', up)
      window.removeEventListener('keydown', key)
    }
  }, [])

  // Redirect to home if not logged in
  useEffect(() => {
    if (!loading && !isLoggedIn && !signedOut) {
      navigate('/', { replace: true })
    }
  }, [loading, isLoggedIn, signedOut, navigate])

  // 1. Fetch user's own store (merchant credentials)
  const { data: store, isLoading: storeLoading } = useQuery({
    queryKey: ['user-store', user?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('stores')
        .select('*')
        .eq('owner_id', user?.id)
        .maybeSingle()

      if (error) throw error
      return data
    },
    enabled: !!user?.id,
  })

  // 2. Fetch customer order history
  const { data: orders } = useQuery({
    queryKey: ['customer-orders', user?.id],
    queryFn: async () => {
      if (!user) return []
      const { data, error } = await supabase
        .from('orders')
        .select('*')
        .eq('customer_id', user.id)
        .order('created_at', { ascending: false })
      
      if (error) throw error
      return data
    },
    enabled: !!user?.id,
  })

  // 3. Fetch active promo codes (vouchers) from DB
  const { data: vouchers, isLoading: vouchersLoading } = useQuery({
    queryKey: ['customer-vouchers'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('discounts')
        .select('*, store:stores(name, slug)')
        .eq('active', true)
        .not('code', 'is', null)
      if (error) throw error
      return data || []
    }
  })

  // 4. Fetch details of followed stores
  const { data: followedStores, isLoading: followedStoresLoading } = useQuery({
    queryKey: ['followed-stores', profile?.followed_stores],
    queryFn: async () => {
      if (!profile?.followed_stores || profile.followed_stores.length === 0) return []
      const { data, error } = await supabase
        .from('stores')
        .select('id, name, slug, tagline, logo_url')
        .in('id', profile.followed_stores)
      if (error) throw error
      return data || []
    },
    enabled: !!profile?.followed_stores && profile.followed_stores.length > 0,
  })

  // 4b. Fetch all discoverable stores (for the "Discover" section)
  const { data: allStores, isLoading: allStoresLoading } = useQuery({
    queryKey: ['all-stores-discover'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('stores')
        .select('id, name, slug, tagline, logo_url')
        .eq('approval_status', 'approved')
      if (error) throw error
      return data || []
    },
    enabled: activeTab === 'followed',
  })

  // Follow / unfollow a store (used in Discover section)
  const [followingInProgress, setFollowingInProgress] = useState<string | null>(null)

  const handleToggleFollow = async (storeId: string, storeName: string) => {
    if (!user || !profile) return
    setFollowingInProgress(storeId)
    try {
      const currentFollows: string[] = profile.followed_stores || []
      const isNowFollowing = currentFollows.includes(storeId)
      const newFollows = isNowFollowing
        ? currentFollows.filter(id => id !== storeId)
        : [...currentFollows, storeId]

      const { error } = await supabase
        .from('profiles')
        .update({ followed_stores: newFollows })
        .eq('id', user.id)

      if (error) throw error

      // Optimistic local mutation
      profile.followed_stores = newFollows
      qc.invalidateQueries({ queryKey: ['customer-profile', user.id] })
      qc.invalidateQueries({ queryKey: ['followed-stores'] })

      if (isNowFollowing) {
        toast.success(`Unfollowed ${storeName}`)
      } else {
        toast.success(`Now following ${storeName}! 🎉`)
      }
    } catch {
      toast.error('Could not update follow status. Please try again.')
    } finally {
      setFollowingInProgress(null)
    }
  }

  // 5. Gather Zustand stores data (Recently viewed, Wishlist)
  const recentProducts = useRecentStore(s => s.recent)
  const wishlistItems = useWishlistStore(s => s.items)

  // 6. Dynamic notification system computed from order logs
  const notifications = useMemo(() => {
    const list = [
      {
        id: 'welcome',
        title: 'Welcome to Catalog!',
        body: 'Start exploring customized vendor shops, bookmark your favorites, and manage your account details.',
        time: profile?.created_at ? new Date(profile.created_at) : new Date(),
        type: 'info'
      }
    ]
    if (orders && orders.length > 0) {
      orders.forEach(order => {
        const orderShort = order.id.split('-')[0].toUpperCase()
        if (order.status !== 'pending') {
          list.push({
            id: `${order.id}-status`,
            title: `Order #${orderShort} updated`,
            body: `Your order is now status: ${order.status.toUpperCase()}`,
            time: new Date(order.created_at), // Fallback if no specific change logs
            type: order.status === 'delivered' ? 'success' : 'info'
          })
        }
      })
    }
    return list.sort((a, b) => b.time.getTime() - a.time.getTime())
  }, [profile?.created_at, orders])

  const signOut = async () => {
    setSignedOut(true)
    await supabase.auth.signOut()
    navigate('/', { replace: true })
  }

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user) return
    setSavingAddress(true)
    try {
      const { error: updateError } = await supabase
        .from('profiles')
        .update({
          phone: phone.trim(),
          address: address.trim()
        })
        .eq('id', user.id)

      localStorage.setItem(`catalog_address_${user.id}`, JSON.stringify({
        phone: phone.trim(),
        address: address.trim()
      }))

      if (updateError) {
        // Fallback works, but warn in dev log
        console.warn('DB write failed, fallback saved locally:', updateError.message)
      }
      
      qc.invalidateQueries({ queryKey: ['customer-profile', user.id] })
      toast.success('Address Book updated!')
      setActiveTab('overview')
    } catch {
      toast.error('Failed to update Address details.')
    } finally {
      setSavingAddress(false)
    }
  }

  const handleCopyCode = (code: string) => {
    navigator.clipboard.writeText(code)
    toast.success(`Copied code: ${code}`)
  }

  if (loading || !profile) {
    return (
      <main className="w-full flex-1 max-w-7xl mx-auto px-4 py-12 pb-28 lg:pb-12">
        <div className="animate-pulse flex gap-6">
          <div className="hidden lg:block w-64 h-96 bg-cream-100 dark:bg-dark-700 rounded-3xl" />
          <div className="flex-1 space-y-4">
            <div className="h-8 w-40 bg-cream-100 dark:bg-dark-700 rounded" />
            <div className="h-32 bg-cream-100 dark:bg-dark-700 rounded-3xl" />
            <div className="h-48 bg-cream-100 dark:bg-dark-700 rounded-3xl" />
          </div>
        </div>
      </main>
    )
  }

  const initials = (profile.display_name || profile.email || '?')
    .split(/\s+/)
    .map(part => part.charAt(0).toUpperCase())
    .slice(0, 2)
    .join('') || '?'

  const navSections: NavSection[] = [
    {
      title: 'Shopping',
      items: [
        { id: 'orders', label: 'Orders', hint: 'Track deliveries and buy again', icon: Package, count: orders?.length },
        { id: 'wishlist', label: 'Saved items', hint: 'Products you’ve hearted', icon: Heart, count: wishlistItems.length },
        { id: 'recent', label: 'Recently viewed', hint: 'Pick up where you left off', icon: Eye, count: recentProducts.length },
        { id: 'followed', label: 'Following', hint: 'Stores you follow, and new ones to find', icon: Storefront, count: profile.followed_stores?.length },
      ],
    },
    {
      title: 'Offers & messages',
      items: [
        { id: 'vouchers', label: 'Coupons', hint: 'Codes you can use at checkout', icon: Ticket, count: vouchers?.length },
        { id: 'inbox', label: 'Inbox', hint: 'Order updates and announcements', icon: ClipboardText, count: notifications.length },
      ],
    },
    {
      title: 'Profile',
      items: [
        { id: 'address', label: 'Addresses', hint: phone || address ? 'Phone and delivery address' : 'Add where to deliver', icon: MapPin },
        { id: 'alerts', label: 'Notifications', hint: pushSubscribed ? 'Push alerts are on' : 'Push alerts are off', icon: Bell },
      ],
    },
  ]

  const current = navSections.flatMap(s => s.items).find(i => i.id === activeTab)
  const pageTitle = activeTab === 'overview' ? 'Account' : activeTab === 'store' ? (store ? 'Your store' : 'Open a store') : current?.label ?? 'Account'
  const firstName = (profile.display_name || '').split(/\s+/)[0] || 'there'
  const closeMenu = () => setSlideMenuOpen(false)

  const sidebarProps = {
    profile,
    initials,
    store,
    isAdmin,
    sections: navSections,
    activeTab,
    onSignOut: signOut,
  }

  return (
    <main className="w-full flex-1 max-w-6xl mx-auto px-4 py-6 sm:py-10 pb-28 lg:pb-12">
      {/* ── Slide menu (mobile). Opens from the Menu button or a swipe from the left edge ── */}
      <AnimatePresence>
        {slideMenuOpen && (
          <div className="fixed inset-0 z-[60] flex lg:hidden" role="dialog" aria-modal="true" aria-label="Account menu">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={closeMenu}
              className="fixed inset-0 bg-black/50"
            />
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 320 }}
              drag="x"
              dragConstraints={{ left: 0, right: 0 }}
              dragElastic={{ left: 0.4, right: 0 }}
              onDragEnd={(_, info) => { if (info.offset.x < -70 || info.velocity.x < -400) closeMenu() }}
              className="relative w-[86%] max-w-sm h-full bg-white dark:bg-dark-900 border-r border-cream-200 dark:border-white/10 shadow-2xl flex flex-col z-10"
            >
              <div className="flex items-center justify-between px-4 pt-4 pb-2">
                <p className="text-sm font-semibold text-dark-800 dark:text-white">Account menu</p>
                <button
                  type="button"
                  onClick={closeMenu}
                  className="w-9 h-9 -mr-2 rounded-xl text-dark-800/60 dark:text-white/60 hover:bg-cream-100 dark:hover:bg-white/5 flex items-center justify-center"
                  aria-label="Close menu"
                >
                  <X size={18} weight="bold" />
                </button>
              </div>
              <div className="flex-1 overflow-y-auto px-4 pb-6 pt-2">
                <SidebarBody {...sidebarProps} onNavigate={closeMenu} onSignOut={() => { closeMenu(); signOut() }} />
              </div>
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      <div className="flex flex-col lg:flex-row gap-10 items-start">
        {/* ── Desktop rail ─────────────────────────────────────────────── */}
        <aside className="hidden lg:block w-64 flex-shrink-0 sticky top-24">
          <SidebarBody {...sidebarProps} />
        </aside>

        <div className="flex-1 w-full min-w-0">
          {/* ── Mobile header: back + title + Menu ─────────────────────── */}
          <div className="lg:hidden mb-5 flex items-center gap-2 min-h-[44px]">
            {activeTab !== 'overview' && (
              <Link
                to="/account"
                aria-label="Back to account"
                className="w-10 h-10 -ml-2 rounded-full flex items-center justify-center text-dark-800 dark:text-white hover:bg-cream-100 dark:hover:bg-white/5"
              >
                <CaretLeft size={22} weight="bold" />
              </Link>
            )}
            <h1 className="flex-1 min-w-0 truncate font-display font-bold text-2xl text-dark-800 dark:text-white">{pageTitle}</h1>
            {activeTab === 'overview' ? (
              <Link
                to="/settings"
                aria-label="Settings"
                className="w-10 h-10 rounded-full flex items-center justify-center text-dark-800/70 dark:text-white/70 hover:bg-cream-100 dark:hover:bg-white/5"
              >
                <GearSix size={22} weight="bold" />
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => setSlideMenuOpen(true)}
                className="h-10 pl-3 pr-4 rounded-full border border-cream-200 dark:border-white/15 bg-white dark:bg-dark-800 text-sm font-semibold text-dark-800 dark:text-white flex items-center gap-2 active:scale-95 transition-transform"
              >
                <List size={18} weight="bold" />
                Menu
              </button>
            )}
          </div>

          {/* ── Desktop header ─────────────────────────────────────────── */}
          <div className="hidden lg:flex items-start justify-between gap-4 mb-6">
            <div>
              <h1 className="font-display font-bold text-3xl text-dark-800 dark:text-white">
                {activeTab === 'overview' ? `Hello, ${firstName}` : pageTitle}
              </h1>
              {activeTab !== 'overview' && current && (
                <p className="text-sm text-dark-800/60 dark:text-white/55 mt-1">{current.hint}</p>
              )}
            </div>
            <Link
              to="/settings"
              className="flex items-center gap-2 px-3.5 py-2 rounded-xl border border-cream-200 dark:border-white/15 text-sm font-medium text-dark-800 dark:text-white hover:bg-cream-100 dark:hover:bg-white/5 transition-colors"
            >
              <GearSix size={16} weight="bold" /> Settings
            </Link>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="space-y-6"
            >
              {/* ── Home ─────────────────────────────────────────────────── */}
              {activeTab === 'overview' && (
                <div className="space-y-6">
                  {/* Mobile home = the menu itself: who you are, where you can work, every section */}
                  <div className="lg:hidden space-y-5">
                    <div className="flex items-center gap-3 min-w-0">
                      {profile.avatar_url ? (
                        <img src={profile.avatar_url} alt="" className="w-14 h-14 rounded-full object-cover flex-shrink-0" />
                      ) : (
                        <div className="w-14 h-14 rounded-full bg-dark-800 dark:bg-white text-white dark:text-dark-800 font-semibold text-lg flex items-center justify-center flex-shrink-0">
                          {initials}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="font-semibold text-dark-800 dark:text-white truncate">{profile.display_name || 'Customer'}</p>
                        <p className="text-xs text-dark-800/55 dark:text-white/50 truncate">{profile.email}</p>
                      </div>
                    </div>
                    <WorkspaceSwitcher store={store} isAdmin={isAdmin} />
                    <SectionList sections={navSections} activeTab={activeTab} variant="hub" />
                  </div>

                  {supported && pushSubscribed === false && (
                    <div className="rounded-2xl border border-brand-400/30 bg-brand-400/[0.07] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <BellRinging size={22} weight="fill" className="text-brand-500 dark:text-brand-400 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-sm font-semibold text-dark-800 dark:text-white">Get order and restock alerts</p>
                          <p className="text-xs text-dark-800/60 dark:text-white/60 mt-0.5">Know when your order ships and when saved items come back.</p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={subscribe}
                        disabled={pushWorking}
                        className="self-start sm:self-center bg-brand-400 hover:bg-brand-500 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition-colors flex items-center gap-2 flex-shrink-0 disabled:opacity-50"
                      >
                        {pushWorking ? <><CircleNotch size={14} className="animate-spin" /> Turning on…</> : 'Turn on alerts'}
                      </button>
                    </div>
                  )}

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="card p-5 flex flex-col justify-between">
                      <div>
                        <h3 className="text-sm font-semibold text-dark-800/60 dark:text-white/55 mb-3">Profile</h3>
                        <p className="text-dark-800 dark:text-white font-semibold">{profile.display_name}</p>
                        <p className="text-dark-800/60 dark:text-white/50 text-xs mt-1 truncate flex items-center gap-1.5">
                          <EnvelopeSimple size={13} /> {profile.email}
                        </p>
                      </div>
                      <Link to="/settings" className="text-brand-500 dark:text-brand-400 hover:underline text-xs font-semibold mt-4">
                        Edit profile or delete account
                      </Link>
                    </div>

                    <div className="card p-5 flex flex-col justify-between">
                      <div>
                        <h3 className="text-sm font-semibold text-dark-800/60 dark:text-white/55 mb-3">Store credit</h3>
                        <p className="text-3xl font-display font-bold text-dark-800 dark:text-white tabular-nums">{formatPrice(profile.store_credit || 0)}</p>
                      </div>
                      <p className="text-xs text-dark-800/55 dark:text-white/50 mt-4">Applied automatically at checkout.</p>
                    </div>

                    <div className="card p-5 flex flex-col justify-between">
                      <div>
                        <h3 className="text-sm font-semibold text-dark-800/60 dark:text-white/55 mb-3">Delivery address</h3>
                        {address ? (
                          <div className="space-y-1 text-sm text-dark-800/80 dark:text-white/80">
                            <p className="font-semibold text-dark-800 dark:text-white">{profile.display_name}</p>
                            {phone && <p>{phone}</p>}
                            <p>{address}</p>
                          </div>
                        ) : (
                          <p className="text-sm text-dark-800/55 dark:text-white/50">No address saved yet. Add one to check out faster.</p>
                        )}
                      </div>
                      <Link to={tabPath('address')} className="text-brand-500 dark:text-brand-400 hover:underline text-xs font-semibold mt-4">
                        {address ? 'Edit address' : 'Add address'}
                      </Link>
                    </div>

                    <div className="card p-5 flex flex-col justify-between">
                      <div>
                        <h3 className="text-sm font-semibold text-dark-800/60 dark:text-white/55 mb-3">Notifications</h3>
                        <p className="text-sm text-dark-800/70 dark:text-white/65">
                          Push alerts are <span className="font-semibold text-dark-800 dark:text-white">{pushSubscribed ? 'on' : 'off'}</span> on this device.
                        </p>
                      </div>
                      <Link to={tabPath('alerts')} className="text-brand-500 dark:text-brand-400 hover:underline text-xs font-semibold mt-4">
                        Change notification settings
                      </Link>
                    </div>
                  </div>
                </div>
              )}

              {/* ── Orders (one implementation, shared with /account/orders) ── */}
              {activeTab === 'orders' && <CustomerOrders embedded />}

              {/* ── Tab: Inbox ───────────────────────────────────────────── */}
              {activeTab === 'inbox' && (
                <div className="space-y-4">
                  <div className="space-y-3">
                    {notifications.map(n => (
                      <div key={n.id} className="card p-5 flex items-start gap-4">
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 mt-0.5 ${
                          n.type === 'success' ? 'bg-green-500/10 text-green-500' : 'bg-brand-400/10 text-brand-400'
                        }`}>
                          <Bell size={16} weight="bold" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex justify-between items-start gap-3 flex-wrap">
                            <h4 className="font-semibold text-sm text-dark-800 dark:text-white">{n.title}</h4>
                            <span className="text-[10px] text-dark-800/40 dark:text-white/45">{n.time.toLocaleDateString()}</span>
                          </div>
                          <p className="text-xs text-dark-800/60 dark:text-white/50 mt-1.5 leading-relaxed">{n.body}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ── Tab: Vouchers ────────────────────────────────────────── */}
              {activeTab === 'vouchers' && (
                <div className="space-y-5">
                  {vouchersLoading ? (
                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="h-28 bg-cream-100 dark:bg-dark-700 animate-pulse rounded-3xl" />
                      <div className="h-28 bg-cream-100 dark:bg-dark-700 animate-pulse rounded-3xl" />
                    </div>
                  ) : !vouchers || vouchers.length === 0 ? (
                    <div className="card p-10 text-center text-dark-800/40 dark:text-white/30 text-sm">
                      No active store coupons found at this time.
                    </div>
                  ) : (
                    <div className="grid sm:grid-cols-2 gap-4">
                      {vouchers.map(v => (
                        <div key={v.id} className="relative overflow-hidden border-2 border-dashed border-brand-400/40 bg-white dark:bg-dark-800 rounded-3xl p-5 shadow-sm flex flex-col justify-between">
                          {/* Circular notch cutouts for coupon style */}
                          <div className="absolute top-1/2 -left-3.5 w-6 h-6 rounded-full bg-cream-50 dark:bg-dark-900 border-r border-brand-400/20 -translate-y-1/2" />
                          <div className="absolute top-1/2 -right-3.5 w-6 h-6 rounded-full bg-cream-50 dark:bg-dark-900 border-l border-brand-400/20 -translate-y-1/2" />

                          <div>
                            <div className="flex justify-between items-start mb-2">
                              <span className="text-[10px] bg-brand-400/10 text-brand-400 px-2.5 py-0.5 rounded-full font-bold uppercase tracking-wide">
                                {v.store?.name || 'Catalog General'}
                              </span>
                              <span className="text-xs font-bold text-brand-400">
                                {v.discount_type === 'percentage' ? `${Math.round(v.value)}% OFF` : `${formatPrice(v.value)} OFF`}
                              </span>
                            </div>
                            <p className="text-xs font-bold text-dark-800 dark:text-white">Valid Storewide</p>
                            <p className="text-[10px] text-dark-800/50 dark:text-white/45 mt-1">Min. order: {formatPrice(v.min_order_amount || 0)}</p>
                          </div>

                          <div className="flex items-center gap-2 mt-4 pt-3 border-t border-cream-100 dark:border-white/5">
                            <span className="font-mono font-bold text-xs bg-cream-100 dark:bg-dark-700 px-3 py-1.5 rounded-xl text-dark-800 dark:text-white flex-1 text-center select-all">{v.code}</span>
                            <button
                              onClick={() => handleCopyCode(v.code)}
                              className="bg-brand-400 hover:bg-brand-500 text-white font-semibold text-xs px-4 py-2 rounded-xl transition-all"
                            >
                              Copy
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── Tab: Wishlist ────────────────────────────────────────── */}
              {activeTab === 'wishlist' && (
                <div className="space-y-4">
                  {wishlistItems.length === 0 ? (
                    <div className="card p-10 text-center text-dark-800/40 dark:text-white/30 text-sm">
                      Your saved list is empty. Tap the heart icon on products to add items here.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      {wishlistItems.map((product, i) => (
                        <ProductCard key={product.id} product={product} index={i} />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── Tab: Followed Sellers ────────────────────────────────── */}
              {activeTab === 'followed' && (
                <div className="space-y-6">
                  {/* Following */}
                  <div className="space-y-3">
                    <h2 className="text-base font-semibold text-dark-800 dark:text-white">Stores you follow</h2>
                    {followedStoresLoading ? (
                      <div className="space-y-3">
                        <div className="h-20 bg-cream-100 dark:bg-dark-700 animate-pulse rounded-2xl" />
                        <div className="h-20 bg-cream-100 dark:bg-dark-700 animate-pulse rounded-2xl" />
                      </div>
                    ) : !followedStores || followedStores.length === 0 ? (
                      <div className="card p-8 text-center text-dark-800/40 dark:text-white/30 text-sm">
                        <Storefront size={40} className="text-brand-400/30 mx-auto mb-3" weight="duotone" />
                        <p>You aren't following any merchant shops yet.</p>
                        <p className="text-xs mt-1">Discover merchants below and tap Follow!</p>
                      </div>
                    ) : (
                      <div className="grid sm:grid-cols-2 gap-3">
                        {followedStores.map(fStore => (
                          <div key={fStore.id} className="card p-4 flex items-center justify-between gap-4">
                            <div className="flex items-center gap-3 min-w-0">
                              {fStore.logo_url ? (
                                <img
                                  src={fStore.logo_url}
                                  alt={fStore.name}
                                  className="w-11 h-11 rounded-xl object-cover border border-cream-200 dark:border-white/10 flex-shrink-0"
                                />
                              ) : (
                                <div className="w-11 h-11 rounded-xl bg-brand-400/10 flex items-center justify-center text-brand-400 flex-shrink-0">
                                  <Storefront size={20} weight="duotone" />
                                </div>
                              )}
                              <div className="min-w-0">
                                <h4 className="text-sm font-bold text-dark-800 dark:text-white truncate">{fStore.name}</h4>
                                <p className="text-[10px] text-dark-800/50 dark:text-white/45 truncate mt-0.5">{fStore.tagline || 'Merchant store'}</p>
                              </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                              <button
                                onClick={() => handleToggleFollow(fStore.id, fStore.name)}
                                disabled={followingInProgress === fStore.id}
                                className="text-[10px] font-bold px-3 py-1.5 rounded-lg bg-cream-100 dark:bg-white/5 hover:bg-red-50 dark:hover:bg-red-950/20 text-dark-800/60 dark:text-white/50 hover:text-red-500 border border-cream-200 dark:border-white/10 transition-all disabled:opacity-50"
                              >
                                {followingInProgress === fStore.id ? '...' : 'Unfollow'}
                              </button>
                              <Link
                                to={`/s/${fStore.slug}`}
                                className="flex items-center gap-1 text-[10px] font-bold px-3 py-1.5 rounded-lg bg-brand-400/10 hover:bg-brand-400/20 text-brand-500 dark:text-brand-400 border border-brand-400/20 transition-colors"
                              >
                                <ArrowSquareOut size={11} /> Visit
                              </Link>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Discover merchants */}
                  <div className="space-y-3">
                    <div className="flex items-center gap-2">
                      <MagnifyingGlass size={16} className="text-brand-400" weight="bold" />
                      <h3 className="text-base font-bold text-dark-800 dark:text-white">Discover Merchants</h3>
                    </div>
                    {allStoresLoading ? (
                      <div className="space-y-3">
                        {[1,2,3].map(i => <div key={i} className="h-16 bg-cream-100 dark:bg-dark-700 animate-pulse rounded-2xl" />)}
                      </div>
                    ) : (() => {
                      const followedIds = new Set(profile?.followed_stores || [])
                      const unfollowed = (allStores || []).filter(s => !followedIds.has(s.id))
                      if (unfollowed.length === 0) return (
                        <div className="card p-6 text-center text-dark-800/40 dark:text-white/30 text-xs">
                          You're following all available stores! 🎉
                        </div>
                      )
                      return (
                        <div className="grid sm:grid-cols-2 gap-3">
                          {unfollowed.map(s => (
                            <div key={s.id} className="card p-4 flex items-center gap-3">
                              {s.logo_url ? (
                                <img src={s.logo_url} alt={s.name} className="w-11 h-11 rounded-xl object-cover border border-cream-200 dark:border-white/10 flex-shrink-0" />
                              ) : (
                                <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-brand-400/15 to-brand-400/5 flex items-center justify-center text-brand-400 flex-shrink-0">
                                  <Storefront size={20} weight="duotone" />
                                </div>
                              )}
                              <div className="flex-1 min-w-0">
                                <h4 className="text-sm font-bold text-dark-800 dark:text-white truncate">{s.name}</h4>
                                <p className="text-[10px] text-dark-800/50 dark:text-white/40 truncate mt-0.5">{s.tagline || 'Merchant store'}</p>
                              </div>
                              <div className="flex items-center gap-2 flex-shrink-0">
                                <button
                                  onClick={() => handleToggleFollow(s.id, s.name)}
                                  disabled={followingInProgress === s.id}
                                  className="flex items-center gap-1 text-[10px] font-bold px-3 py-1.5 rounded-lg bg-brand-400 hover:bg-brand-500 text-white transition-colors disabled:opacity-50"
                                >
                                  {followingInProgress === s.id
                                    ? <span className="w-3 h-3 rounded-full border-2 border-white border-t-transparent animate-spin inline-block" />
                                    : <UserPlus size={11} weight="bold" />}
                                  {followingInProgress === s.id ? '' : 'Follow'}
                                </button>
                                <Link
                                  to={`/s/${s.slug}`}
                                  className="flex items-center gap-1 text-[10px] font-bold px-3 py-1.5 rounded-lg bg-cream-100 dark:bg-white/5 hover:bg-cream-200 dark:hover:bg-white/10 text-dark-800/60 dark:text-white/50 border border-cream-200 dark:border-white/10 transition-colors"
                                >
                                  <ArrowSquareOut size={11} /> View
                                </Link>
                              </div>
                            </div>
                          ))}
                        </div>
                      )
                    })()}
                  </div>
                </div>
              )}

              {/* ── Tab: Recently Viewed ─────────────────────────────────── */}
              {activeTab === 'recent' && (
                <div className="space-y-4">
                  {recentProducts.length === 0 ? (
                    <div className="card p-10 text-center text-dark-800/40 dark:text-white/30 text-sm">
                      Products you view will be compiled here.
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                      {recentProducts.map((product, i) => (
                        <ProductCard key={product.id} product={product} index={i} />
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* ── Tab: Address Book ────────────────────────────────────── */}
              {activeTab === 'address' && (
                <div className="card p-6">
                  <form onSubmit={handleSaveAddress} className="space-y-4">
                    <div>
                      <label className="block text-dark-800/60 dark:text-white/50 text-xs font-bold uppercase tracking-wider mb-1.5">Phone Number</label>
                      <input
                        type="tel"
                        required
                        value={phone}
                        onChange={e => setPhone(e.target.value)}
                        placeholder="e.g. 024XXXXXXX"
                        className="input w-full"
                      />
                    </div>
                    <div>
                      <label className="block text-dark-800/60 dark:text-white/50 text-xs font-bold uppercase tracking-wider mb-1.5">Shipping Address</label>
                      <textarea
                        required
                        value={address}
                        onChange={e => setAddress(e.target.value)}
                        placeholder="Street details, building number, region, landmarks..."
                        rows={4}
                        className="input w-full resize-none"
                      />
                    </div>
                    <div className="flex justify-end gap-3 pt-2">
                      <button
                        type="button"
                        onClick={() => setActiveTab('overview')}
                        className="btn-ghost"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={savingAddress}
                        className="btn-primary"
                      >
                        {savingAddress ? 'Saving...' : 'Save Default Address'}
                      </button>
                    </div>
                  </form>
                </div>
              )}

              {/* ── Tab: Notification Settings ───────────────────────────── */}
              {activeTab === 'alerts' && (
                <div className="card p-6 space-y-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        {pushSubscribed ? (
                          <Bell size={18} weight="fill" className="text-brand-400" />
                        ) : (
                          <BellSlash size={18} weight="duotone" className="text-dark-800/40 dark:text-white/40" />
                        )}
                        <h4 className="text-dark-800 dark:text-white font-semibold">New-arrival notifications</h4>
                      </div>
                      <p className="text-dark-800/55 dark:text-white/50 text-xs mt-1.5 leading-relaxed">
                        {!supported
                          ? 'Push notifications are not supported on this device. If you are on an iPhone, please add this app to your Home Screen first.'
                          : pushSubscribed === null
                            ? 'Verifying device support...'
                            : 'Enable push alerts to get notified instantly whenever a new collection goes live.'}
                      </p>
                      {pushError && <p className="text-red-500 text-[10px] mt-2 font-medium">{pushError}</p>}
                    </div>
                    <button
                      type="button"
                      onClick={toggle}
                      disabled={!supported || pushSubscribed === null}
                      aria-label="Toggle notifications"
                      className={`relative inline-flex h-7 w-12 flex-shrink-0 items-center rounded-full transition-colors cursor-pointer ${
                        pushSubscribed ? 'bg-brand-400' : 'bg-cream-200 dark:bg-dark-700'
                      } ${(!supported || pushSubscribed === null) ? 'opacity-50 cursor-not-allowed' : ''}`}
                    >
                      <span
                        className={`inline-flex items-center justify-center h-5 w-5 transform rounded-full bg-white shadow-md transition-transform duration-200 ease-out ${
                          pushSubscribed ? 'translate-x-6' : 'translate-x-1'
                        }`}
                      >
                        {pushWorking && (
                          <span className="w-2.5 h-2.5 rounded-full border-2 border-brand-400 border-t-transparent animate-spin" />
                        )}
                      </span>
                    </button>
                  </div>
                  {pushSubscribed && (
                    <p className="text-green-600 dark:text-green-400 text-xs font-semibold mt-3 inline-flex items-center gap-1.5">
                      <CheckCircle size={13} weight="fill" /> You will be notified of new product arrivals
                    </p>
                  )}
                </div>
              )}

              {/* ── Tab: Store Setup ─────────────────────────────────────── */}
              {activeTab === 'store' && (
                <div className="card p-6">
                  {storeLoading ? (
                    <div className="animate-pulse h-32 bg-cream-100 dark:bg-dark-700 rounded-3xl" />
                  ) : store ? (
                    <div className="space-y-4">
                      <h2 className="text-lg font-bold text-dark-800 dark:text-white flex items-center gap-2">
                        <Storefront size={20} weight="fill" className="text-emerald-600 dark:text-emerald-400" />
                        {store.name}
                      </h2>
                      <p className="text-sm text-dark-800/65 dark:text-white/60 leading-relaxed max-w-prose">
                        Products, orders and settings for your store live in your store dashboard, separate from your shopping account.
                      </p>
                      <div className="flex flex-wrap gap-3 pt-2">
                        <Link to="/merchant" onClick={() => useManagedStore.getState().stop()} className="bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition-colors">
                          Open store dashboard
                        </Link>
                        <a href={`/s/${store.slug}`} target="_blank" rel="noreferrer" className="bg-cream-100 dark:bg-dark-700 text-dark-800 dark:text-white hover:bg-cream-200 dark:hover:bg-dark-600 text-xs font-semibold px-4 py-2.5 rounded-xl border border-cream-200 dark:border-white/10 transition-all flex items-center gap-1.5">
                          View storefront <ArrowSquareOut size={13} />
                        </a>
                      </div>
                    </div>
                  ) : (
                    <div>
                      {showCreateWizard ? (
                        <StoreCreationWizard
                          onCancel={() => setShowCreateWizard(false)}
                          onSuccess={() => {
                            setShowCreateWizard(false)
                            qc.invalidateQueries({ queryKey: ['user-store', user?.id] })
                          }}
                        />
                      ) : (
                        <div className="space-y-3">
                          <h3 className="text-lg font-bold text-dark-800 dark:text-white">Become a Merchant</h3>
                          <p className="text-xs text-dark-800/60 dark:text-white/50 leading-relaxed">
                            Create your own online catalog store in minutes. Upload listings, configure custom currencies, and accept orders directly on WhatsApp.
                          </p>
                          <button
                            onClick={() => setShowCreateWizard(true)}
                            className="bg-brand-400 hover:bg-brand-500 text-white font-semibold text-xs px-4 py-2.5 rounded-xl transition-all shadow-sm"
                          >
                            Launch Store Setup
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </main>
  )
}

// ─── Multi-Step Store Creation Wizard ─────────────────────────────────────────

const CURRENCIES = ['GHS', 'USD', 'GBP', 'EUR', 'NGN', 'KES', 'ZAR']

function StoreCreationWizard({ onCancel, onSuccess }: { onCancel: () => void; onSuccess: () => void }) {
  const { user } = useCustomerSession()
  const [step, setStep] = useState(1)
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  // Form fields
  const [name, setName] = useState('')
  const [slug, setSlug] = useState('')
  const [tagline, setTagline] = useState('')
  const [whatsapp, setWhatsapp] = useState('')
  const [currency, setCurrency] = useState('GHS')

  // Slug availability
  const [slugChecking, setSlugChecking] = useState(false)
  const [slugAvailable, setSlugAvailable] = useState<boolean | null>(null)
  const [slugTimer, setSlugTimer] = useState<ReturnType<typeof setTimeout> | null>(null)

  const handleNameChange = (val: string) => {
    setName(val)
    const generated = val
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)+/g, '')
    setSlug(generated)
    checkSlug(generated)
  }

  const handleSlugChange = (val: string) => {
    const clean = val.toLowerCase().replace(/[^a-z0-9-]/g, '')
    setSlug(clean)
    checkSlug(clean)
  }

  const checkSlug = (value: string) => {
    setSlugAvailable(null)
    if (slugTimer) clearTimeout(slugTimer)
    if (!value || value.length < 3) return
    setSlugChecking(true)
    const t = setTimeout(async () => {
      const { data } = await supabase
        .from('stores')
        .select('id')
        .eq('slug', value)
        .maybeSingle()
      setSlugAvailable(!data)
      setSlugChecking(false)
    }, 500)
    const timerId = t as unknown as ReturnType<typeof setTimeout>
    setSlugTimer(timerId)
  }

  const canProceedStep1 = name.trim().length >= 2 && slug.length >= 3 && slugAvailable === true
  const canProceedStep2 = whatsapp.trim().replace(/\D/g, '').length >= 7

  const handleSubmit = async () => {
    setError('')
    setLoading(true)
    try {
      const { error: insertError } = await supabase.from('stores').insert({
        name: name.trim(),
        slug: slug.trim(),
        tagline: tagline.trim() || null,
        whatsapp_number: whatsapp.trim().replace(/\D/g, ''),
        currency,
        owner_id: user?.id,
      })
      if (insertError) throw insertError
      setDone(true)
      setTimeout(onSuccess, 4000)
    } catch (err: any) {
      setError(err.message || 'Failed to create store. Please try again.')
      setLoading(false)
    }
  }

  if (done) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.92 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-6 space-y-4"
      >
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          className="w-16 h-16 bg-gradient-to-br from-green-400 to-emerald-500 rounded-full flex items-center justify-center mx-auto shadow-lg"
        >
          <CheckCircle size={32} weight="fill" className="text-white" />
        </motion.div>
        <div>
          <h3 className="text-dark-800 dark:text-white font-bold text-lg">🎉 Your store is live!</h3>
          <p className="text-dark-800/55 dark:text-white/50 text-sm mt-1">
            <span className="font-semibold text-brand-400">{name}</span> is ready to go.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-2 justify-center pt-2">
          <Link
            to="/merchant"
            onClick={() => useManagedStore.getState().stop()}
            className="bg-brand-400 hover:bg-brand-500 text-white font-semibold px-5 py-2.5 rounded-xl text-sm transition-colors shadow-sm"
          >
            Open store dashboard
          </Link>
          <a
            href={`/s/${slug}`}
            target="_blank"
            rel="noreferrer"
            className="border border-cream-200 dark:border-white/10 text-dark-800 dark:text-white/80 hover:border-brand-400/40 font-semibold px-5 py-2.5 rounded-xl text-sm transition-colors flex items-center justify-center gap-1.5"
          >
            View Storefront <ArrowSquareOut size={13} />
          </a>
        </div>
      </motion.div>
    )
  }

  const steps = ['Identity', 'Contact', 'Review']

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-bold text-dark-800 dark:text-white text-base">Create Your Storefront</h3>
          <p className="text-xs text-dark-800/45 dark:text-white/35 mt-0.5">Step {step} of 3 — {steps[step - 1]}</p>
        </div>
        <button
          type="button"
          onClick={onCancel}
          className="text-xs text-dark-800/40 dark:text-white/30 hover:text-dark-800/70 dark:hover:text-white/60 transition-colors"
        >
          Cancel
        </button>
      </div>

      <div className="flex items-center gap-1.5">
        {steps.map((_s, i) => (
          <div key={i} className={`h-1.5 flex-1 rounded-full transition-all duration-500 ${
            i + 1 <= step ? 'bg-brand-400' : 'bg-cream-200 dark:bg-dark-600'
          }`} />
        ))}
      </div>

      {error && (
        <div className="p-3 bg-red-50 dark:bg-red-950/20 text-red-600 dark:text-red-400 rounded-xl text-xs font-medium border border-red-200 dark:border-red-800/30">
          {error}
        </div>
      )}

      {step === 1 && (
        <motion.div
          key="step1"
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-dark-800/60 dark:text-white/45 mb-1.5">
              Store Name <span className="text-red-400">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="e.g. Aura Styles"
              value={name}
              onChange={e => handleNameChange(e.target.value)}
              className="w-full bg-cream-100 dark:bg-dark-700 border border-cream-200 dark:border-white/10 focus:border-brand-400 focus:ring-1 focus:ring-brand-400/20 rounded-xl px-3 py-2.5 text-sm outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-dark-800/60 dark:text-white/45 mb-1.5">
              Store URL <span className="text-red-400">*</span>
            </label>
            <div className={`flex items-center bg-cream-100 dark:bg-dark-700 border rounded-xl px-3 py-2.5 text-sm transition-all ${
              slug.length >= 3
                ? slugAvailable === true ? 'border-green-400/60' : slugAvailable === false ? 'border-red-400/60' : 'border-cream-200 dark:border-white/10'
                : 'border-cream-200 dark:border-white/10'
            }`}>
              <span className="text-dark-800/35 dark:text-white/30 text-xs mr-1 flex-shrink-0">{window.location.host}/s/</span>
              <input
                type="text"
                required
                placeholder="aura-styles"
                value={slug}
                onChange={e => handleSlugChange(e.target.value)}
                className="flex-1 bg-transparent border-none outline-none p-0 text-sm min-w-0"
              />
              <span className="ml-2 flex-shrink-0 w-4 text-center">
                {slugChecking && (
                  <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-brand-400 border-t-transparent animate-spin" />
                )}
                {!slugChecking && slug.length >= 3 && slugAvailable === true && (
                  <span className="text-green-500 text-xs font-bold">✓</span>
                )}
                {!slugChecking && slug.length >= 3 && slugAvailable === false && (
                  <span className="text-red-400 text-xs font-bold">✗</span>
                )}
              </span>
            </div>
            {slug.length >= 3 && !slugChecking && slugAvailable === false && (
              <p className="text-red-400 text-xs mt-1">This URL is already taken. Try another.</p>
            )}
            {slug.length >= 3 && !slugChecking && slugAvailable === true && (
              <p className="text-green-500 text-xs mt-1">Available ✓</p>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-dark-800/60 dark:text-white/45 mb-1.5">
              Tagline <span className="text-dark-800/30 dark:text-white/25 font-normal normal-case">(optional)</span>
            </label>
            <input
              type="text"
              placeholder="e.g. Your go-to for streetwear"
              value={tagline}
              onChange={e => setTagline(e.target.value)}
              maxLength={80}
              className="w-full bg-cream-100 dark:bg-dark-700 border border-cream-200 dark:border-white/10 focus:border-brand-400 focus:ring-1 focus:ring-brand-400/20 rounded-xl px-3 py-2.5 text-sm outline-none transition-all"
            />
          </div>

          <div className="flex justify-end pt-1">
            <button
              type="button"
              disabled={!canProceedStep1}
              onClick={() => setStep(2)}
              className="bg-brand-400 hover:bg-brand-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold px-5 py-2 rounded-xl text-sm transition-colors"
            >
              Next: Contact →
            </button>
          </div>
        </motion.div>
      )}

      {step === 2 && (
        <motion.div
          key="step2"
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-4"
        >
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-dark-800/60 dark:text-white/45 mb-1.5">
              WhatsApp Number <span className="text-red-400">*</span>
            </label>
            <p className="text-xs text-dark-800/45 dark:text-white/35 mb-2">
              Customers will message you here to place orders. Include country code — e.g. <span className="font-mono">233574090147</span>.
            </p>
            <input
              type="tel"
              required
              placeholder="233574090147"
              value={whatsapp}
              onChange={e => setWhatsapp(e.target.value)}
              className="w-full bg-cream-100 dark:bg-dark-700 border border-cream-200 dark:border-white/10 focus:border-brand-400 focus:ring-1 focus:ring-brand-400/20 rounded-xl px-3 py-2.5 text-sm outline-none transition-all"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-dark-800/60 dark:text-white/45 mb-1.5">
              Currency
            </label>
            <div className="grid grid-cols-4 gap-2">
              {CURRENCIES.map(c => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  className={`py-2 rounded-xl text-xs font-bold border transition-all ${
                    currency === c
                      ? 'bg-brand-400 text-white border-brand-400 shadow-sm'
                      : 'bg-cream-100 dark:bg-dark-700 text-dark-800/60 dark:text-white/50 border-cream-200 dark:border-white/10 hover:border-brand-400/40'
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-between pt-1">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="text-sm text-dark-800/50 dark:text-white/40 hover:text-dark-800/80 dark:hover:text-white/70 font-semibold transition-colors"
            >
              ← Back
            </button>
            <button
              type="button"
              disabled={!canProceedStep2}
              onClick={() => setStep(3)}
              className="bg-brand-400 hover:bg-brand-500 disabled:opacity-40 disabled:cursor-not-allowed text-white font-semibold px-5 py-2 rounded-xl text-sm transition-colors"
            >
              Review →
            </button>
          </div>
        </motion.div>
      )}

      {step === 3 && (
        <motion.div
          key="step3"
          initial={{ opacity: 0, x: 16 }}
          animate={{ opacity: 1, x: 0 }}
          className="space-y-4"
        >
          <div className="bg-cream-50 dark:bg-dark-700/50 border border-cream-200 dark:border-white/10 rounded-2xl p-4 space-y-2.5">
            <p className="text-xs font-bold uppercase tracking-wider text-dark-800/45 dark:text-white/30 mb-3">Your store details</p>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2.5">
              <span className="text-dark-800/50 dark:text-white/40 text-xs">Store Name</span>
              <span className="font-semibold text-dark-800 dark:text-white text-xs">{name}</span>

              <span className="text-dark-800/50 dark:text-white/40 text-xs">URL</span>
              <span className="font-mono text-brand-400 text-xs truncate">/s/{slug}</span>

              {tagline && <>
                <span className="text-dark-800/50 dark:text-white/40 text-xs">Tagline</span>
                <span className="text-dark-800 dark:text-white text-xs italic truncate">"{tagline}"</span>
              </>}

              <span className="text-dark-800/50 dark:text-white/40 text-xs">WhatsApp</span>
              <span className="text-dark-800 dark:text-white text-xs">+{whatsapp.replace(/\D/g, '')}</span>

              <span className="text-dark-800/50 dark:text-white/40 text-xs">Currency</span>
              <span className="font-bold text-dark-800 dark:text-white text-xs">{currency}</span>
            </div>
          </div>

          <p className="text-xs text-dark-800/40 dark:text-white/30">
            You can update all of these from your Admin Dashboard → Settings at any time.
          </p>

          <div className="flex justify-between pt-1">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="text-sm text-dark-800/50 dark:text-white/40 hover:text-dark-800/80 dark:hover:text-white/70 font-semibold transition-colors"
            >
              ← Back
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={handleSubmit}
              className="bg-brand-400 hover:bg-brand-500 disabled:opacity-50 text-white font-semibold px-6 py-2 rounded-xl text-sm transition-colors shadow-sm flex items-center gap-2"
            >
              {loading ? (
                <>
                  <span className="inline-block w-3.5 h-3.5 rounded-full border-2 border-white border-t-transparent animate-spin" />
                  Launching...
                </>
              ) : (
                '🚀 Launch Store'
              )}
            </button>
          </div>
        </motion.div>
      )}
    </div>
  )
}
