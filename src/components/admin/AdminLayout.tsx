import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { LayoutDashboard, Package, ShoppingBag, Settings, LogOut, Store, ExternalLink, Menu, X, MessageSquareQuote, Palette, ClipboardCheck, Users, Percent, Sliders, Boxes, AlertTriangle, FolderTree, FileText, Newspaper } from 'lucide-react'
import { AnimatePresence, motion } from 'framer-motion'
import { supabase } from '../../lib/supabase'
import { useAdminContext } from '../../hooks/useAdminContext'
import { formatPrice, playNotificationSound } from '../../lib/utils'
import { toast } from 'sonner'
import AdminErrorBoundary from './AdminErrorBoundary'
import ManagingBanner from './ManagingBanner'
import { useManagedStore } from '../../store/managedStoreStore'

type NavItem = { path: string; label: string; icon: typeof LayoutDashboard; exact?: boolean; adminOnly?: boolean }

// Grouped so the sidebar scans quickly. Items marked adminOnly edit
// site-wide content; sellers can't change them, so they don't see them.
const navGroups: { label: string | null; items: NavItem[] }[] = [
  { label: null, items: [{ path: '/admin', label: 'Dashboard', icon: LayoutDashboard, exact: true }] },
  {
    label: 'Shop',
    items: [
      { path: '/admin/orders', label: 'Orders', icon: ShoppingBag },
      { path: '/admin/products', label: 'Products', icon: Package },
      { path: '/admin/inventory', label: 'Inventory', icon: Boxes },
      { path: '/admin/discounts', label: 'Discounts', icon: Percent },
      { path: '/admin/reviews', label: 'Reviews', icon: MessageSquareQuote },
    ],
  },
  {
    label: 'Catalog',
    items: [
      { path: '/admin/categories', label: 'Categories', icon: FolderTree, adminOnly: true },
      { path: '/admin/price-ranges', label: 'Price ranges', icon: Sliders, adminOnly: true },
    ],
  },
  {
    label: 'Content',
    items: [
      { path: '/admin/blog', label: 'Blog & stories', icon: Newspaper, adminOnly: true },
      { path: '/admin/pages', label: 'Pages & legal', icon: FileText, adminOnly: true },
    ],
  },
  {
    label: 'Platform',
    items: [
      { path: '/admin/approvals', label: 'Approvals', icon: ClipboardCheck, adminOnly: true },
      { path: '/admin/subscribers', label: 'Subscribers', icon: Users, adminOnly: true },
      { path: '/admin/settings', label: 'Settings', icon: Settings },
    ],
  },
]

type AdminTheme = 'light' | 'amoled' | 'gold'

const ADMIN_THEME_KEY = 'catalog-admin-theme'

const adminThemes: { value: AdminTheme; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'amoled', label: 'AMOLED' },
  { value: 'gold', label: 'Gold' },
]

function getInitialAdminTheme(): AdminTheme {
  if (typeof window === 'undefined') return 'light'
  const stored = localStorage.getItem(ADMIN_THEME_KEY)
  return stored === 'amoled' || stored === 'gold' || stored === 'light' ? stored : 'light'
}

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const { data: context } = useAdminContext()
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [adminTheme, setAdminTheme] = useState<AdminTheme>(getInitialAdminTheme)
  const [isAdmin, setIsAdmin] = useState(false)
  const [storeName, setStoreName] = useState('Admin')
  const [storeSlug, setStoreSlug] = useState('')
  const managed = useManagedStore(s => s.store)
  const stopManaging = useManagedStore(s => s.stop)

  // Real-time sound notification listener for new orders
  useEffect(() => {
    if (!context) return

    let mounted = true
    const channel = supabase
      .channel('new-orders-realtime-alert')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'orders' },
        (payload) => {
          if (!mounted) return
          const newOrder = payload.new

          // Check if this order belongs to the current merchant's store or if the user is a platform admin
          const isOwnStore = !context.isAdmin && context.storeId && newOrder.store_id === context.storeId
          const isPlatformAdmin = context.isAdmin

          if (isOwnStore || isPlatformAdmin) {
            // Play synthesized order alert sound
            playNotificationSound()

            // Trigger visual toaster alert with action link
            const orderIdShort = newOrder.id.slice(-6).toUpperCase()
            const customer = newOrder.customer_name || 'Customer'
            const totalFormatted = formatPrice(newOrder.total)
            
            toast.success(
              `🔔 New Order #${orderIdShort} from ${customer} (${totalFormatted})!`,
              {
                duration: 12000,
                action: {
                  label: 'View Orders',
                  onClick: () => navigate('/admin/orders')
                }
              }
            )
          }
        }
      )
      .subscribe()

    return () => {
      mounted = false
      supabase.removeChannel(channel)
    }
  }, [context, navigate])

  useEffect(() => {
    localStorage.setItem(ADMIN_THEME_KEY, adminTheme)
  }, [adminTheme])

  useEffect(() => {
    setDrawerOpen(false)
  }, [location.pathname])

  useEffect(() => {
    document.body.style.overflow = drawerOpen ? 'hidden' : ''
    return () => {
      document.body.style.overflow = ''
    }
  }, [drawerOpen])

  useEffect(() => {
    let mounted = true
    const fetchStoreContext = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user || !mounted) return

      const admin = session.user.app_metadata?.role === 'admin'

      // Running a client's store: show exactly what its owner would see.
      if (admin && managed) {
        setIsAdmin(false)
        setStoreName(managed.name)
        setStoreSlug(managed.slug)
        return
      }

      setIsAdmin(admin)
      if (admin) {
        setStoreName('Platform Admin')
        setStoreSlug('')
        return
      }

      // Fetch user's store
      const { data: store } = await supabase
        .from('stores')
        .select('name, slug')
        .eq('owner_id', session.user.id)
        .maybeSingle()

      if (mounted && store) {
        setStoreName(store.name)
        setStoreSlug(store.slug)
      }
    }
    fetchStoreContext()
    return () => {
      mounted = false
    }
  }, [managed])

  const handleLogout = async () => {
    stopManaging()
    await supabase.auth.signOut()
    // Drop cached admin data so the next account to sign in on this browser
    // never sees the previous account's role or numbers.
    queryClient.clear()
    navigate('/admin/login')
  }

  const isActive = (path: string, exact?: boolean) =>
    exact ? location.pathname === path : location.pathname.startsWith(path)

  // Query real-time inventory alerts (out of stock + low stock)
  const { data: inventoryAlerts } = useQuery({
    queryKey: ['admin-inventory-alerts', context?.storeId],
    queryFn: async () => {
      let query = supabase.from('products').select('id, stock, stock_status')
      if (context?.storeId) {
        query = query.eq('store_id', context.storeId)
      }
      const { data } = await query
      if (!data) return { outOfStock: 0, lowStock: 0, totalAlerts: 0 }
      let outOfStock = 0
      let lowStock = 0
      for (const p of data) {
        const s = typeof p.stock === 'number' ? p.stock : 0
        if (s <= 0 || p.stock_status === 'out_of_stock') {
          outOfStock++
        } else if (s <= 3 || p.stock_status === 'few_units_left') {
          lowStock++
        }
      }
      return { outOfStock, lowStock, totalAlerts: outOfStock + lowStock }
    },
    enabled: !!context,
    refetchInterval: 30000,
  })

  const fixPath = (item: NavItem): NavItem =>
    item.path === '/admin' ? { ...item, path: isAdmin ? '/admin' : '/merchant' } : item

  const visibleGroups = navGroups
    .map(group => ({ ...group, items: group.items.filter(item => isAdmin || !item.adminOnly).map(fixPath) }))
    .filter(group => group.items.length > 0)

  const filteredNavItems = visibleGroups.flatMap(group => group.items)

  const currentLabel =
    filteredNavItems.find(item => isActive(item.path, item.exact))?.label ?? storeName

  const SidebarBody = (
    <>
      <div className="p-5 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          {/* Ink = whole-marketplace admin, green = a merchant's own store. Matches the account page switcher. */}
          <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 ${isAdmin ? 'bg-gray-900' : 'bg-emerald-600'}`}>
            <Store size={16} className="text-white" />
          </div>
          <div className="min-w-0">
            <span className="block font-bold text-gray-900 truncate max-w-[140px] leading-tight">{storeName}</span>
            <span className={`block text-[11px] font-medium leading-tight ${isAdmin ? 'text-gray-500' : 'text-emerald-700'}`}>
              {isAdmin ? 'Platform admin' : managed && !managed.own ? 'Client store' : 'Your store'}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          aria-label="Close menu"
          className="lg:hidden w-9 h-9 rounded-xl text-gray-500 hover:bg-gray-100 flex items-center justify-center"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-3">
        {visibleGroups.map((group, gi) => (
        <div key={group.label ?? gi} className="space-y-0.5">
        {group.label && <p className="px-3 pb-1 text-xs font-medium text-gray-400">{group.label}</p>}
        {group.items.map(item => {
          const isInventory = item.path === '/admin/inventory'
          const alertCount = isInventory ? (inventoryAlerts?.totalAlerts || 0) : 0
          const hasOut = isInventory && (inventoryAlerts?.outOfStock || 0) > 0
          const active = isActive(item.path, item.exact)

          return (
            <Link
              key={item.path}
              to={item.path}
              className={`flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-all ${
                active
                  ? 'bg-gray-900 text-white'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              }`}
            >
              <div className="flex items-center gap-3">
                <item.icon size={17} />
                <span>{item.label}</span>
              </div>
              {alertCount > 0 && (
                <span
                  className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${
                    active
                      ? 'bg-white text-gray-900'
                      : hasOut
                      ? 'bg-red-500 text-white'
                      : 'bg-amber-500 text-white'
                  }`}
                  title={`${alertCount} items require stock attention`}
                >
                  {alertCount}
                </span>
              )}
            </Link>
          )
        })}
        </div>
        ))}
      </nav>

      <div className="p-3 border-t border-gray-100 space-y-3">
        <div className="px-3">
          <div className="flex items-center gap-2 text-xs font-medium text-gray-400 mb-2">
            <Palette size={13} />
            Admin theme
          </div>
          <div className="grid grid-cols-3 gap-1 rounded-xl bg-gray-100 p-1">
            {adminThemes.map(theme => (
              <button
                key={theme.value}
                type="button"
                onClick={() => setAdminTheme(theme.value)}
                className={`rounded-lg px-2 py-1.5 text-[11px] font-semibold transition-colors ${
                  adminTheme === theme.value
                    ? 'bg-brand-400 text-white shadow-sm'
                    : 'text-gray-600 hover:bg-white hover:text-gray-900'
                }`}
              >
                {theme.label}
              </button>
            ))}
          </div>
        </div>
        <a
          href={storeSlug ? `/s/${storeSlug}` : "/"}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:bg-gray-50 hover:text-gray-900 transition-all"
        >
          <ExternalLink size={17} /> {storeSlug ? (managed && !managed.own ? 'View their store' : 'View your store') : 'View marketplace'}
        </a>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-600 hover:bg-red-50 hover:text-red-600 transition-all"
        >
          <LogOut size={17} /> Logout
        </button>
      </div>
    </>
  )

  return (
    <div className={`admin-shell admin-theme-${adminTheme} min-h-dvh bg-[var(--admin-bg)] overflow-x-hidden`}>
      {/* Mobile top bar */}
      <header className="lg:hidden sticky top-0 z-30 bg-white/85 backdrop-blur-xl border-b border-gray-100 safe-top">
        <div className="h-14 px-4 flex items-center justify-between">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            aria-label="Open menu"
            className="w-10 h-10 -ml-2 rounded-xl text-gray-700 hover:bg-gray-100 flex items-center justify-center"
          >
            <Menu size={20} />
          </button>
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 bg-brand-400 rounded-lg flex items-center justify-center">
              <Store size={14} className="text-white" />
            </div>
            <span className="font-semibold text-gray-900 text-sm">{currentLabel}</span>
          </div>
          <div className="flex items-center gap-1">
            {(inventoryAlerts?.totalAlerts || 0) > 0 && (
              <Link
                to="/admin/inventory"
                className={`p-2 rounded-xl flex items-center gap-1 text-xs font-bold ${
                  (inventoryAlerts?.outOfStock || 0) > 0
                    ? 'bg-red-50 text-red-600'
                    : 'bg-amber-50 text-amber-600'
                }`}
                title="Stock alerts"
              >
                <AlertTriangle size={14} />
                <span>{inventoryAlerts?.totalAlerts}</span>
              </Link>
            )}
            <a
              href={storeSlug ? `/s/${storeSlug}` : '/'}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={storeSlug ? 'View your store' : 'View marketplace'}
              className="w-10 h-10 -mr-2 rounded-xl text-gray-700 hover:bg-gray-100 flex items-center justify-center"
            >
              <ExternalLink size={18} />
            </a>
          </div>
        </div>
      </header>

      {/* Desktop sidebar (persistent) */}
      <aside className="hidden lg:flex w-56 bg-white border-r border-gray-100 flex-col fixed inset-y-0 z-30 overflow-y-auto overscroll-contain">
        {SidebarBody}
      </aside>

      {/* Mobile drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <>
            <motion.div
              key="backdrop"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setDrawerOpen(false)}
              className="lg:hidden fixed inset-0 bg-black/40 z-40 admin-drawer-overlay"
            />
            <motion.aside
              key="drawer"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', stiffness: 380, damping: 36 }}
              className="lg:hidden fixed inset-y-0 left-0 w-72 max-w-[85vw] h-dvh bg-white border-r border-gray-100 flex flex-col z-50 safe-top overflow-y-auto overscroll-contain pb-[env(safe-area-inset-bottom)]"
            >
              {SidebarBody}
            </motion.aside>
          </>
        )}
      </AnimatePresence>

      {/* Main content */}
      <main className="lg:ml-56">
        <ManagingBanner />
        <AdminErrorBoundary key={location.pathname}>{children}</AdminErrorBoundary>
      </main>
    </div>
  )
}
