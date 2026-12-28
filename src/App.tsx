import { toWhatsAppNumber } from './lib/utils'
import { lazy, Suspense, useEffect, useState, useRef } from 'react'
import { BrowserRouter, Routes, Route, Navigate, useLocation, Link, useParams } from 'react-router-dom'

// Scrolls to the top of the page on every route change.
function ScrollToTop() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo({ top: 0, behavior: 'instant' }) }, [pathname])
  return null
}
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { supabase } from './lib/supabase'
import type { Session } from '@supabase/supabase-js'
import { syncOfflineOrders } from './lib/offlineOrders'
import { motion, AnimatePresence } from 'framer-motion'
import { StoreContext, useStoreContext } from './contexts/StoreContext'
import type { StoreContextValue } from './contexts/StoreContext'
import { useDynamicPWA } from './hooks/useDynamicPWA'
import { Store, MessageCircle } from 'lucide-react'
import { useStoreSettings } from './hooks/useStoreSettings'

import Navbar from './components/layout/Navbar'
import Footer from './components/layout/Footer'
import BottomNav from './components/layout/BottomNav'
import AnnouncementBanner from './components/layout/AnnouncementBanner'
import StoreNavbar from './components/store/StoreNavbar'
import StoreBottomNav from './components/store/StoreBottomNav'
import StoreFooter from './components/store/StoreFooter'
import ShopLoader from './components/ui/ShopLoader'
import OfflineIndicator from './components/ui/OfflineIndicator'
import SignInModal from './components/ui/SignInModal'
import ToastContainer from './components/ui/ToastContainer'
import ScrollToTopButton from './components/ui/ScrollToTop'
import { Toaster } from 'sonner'
import PWAInstallPrompt from './components/ui/PWAInstallPrompt'
import AppReviewPrompt, { trackSession } from './components/ui/AppReviewPrompt'
import NewArrivalsListener from './components/ui/NewArrivalsListener'
import CartSync from './components/ui/CartSync'
import WishlistSync from './components/ui/WishlistSync'
import { useSignInStore } from './store/signInStore'
import { useCustomerSession } from './hooks/useCustomerSession'
import { applyTheme, initialColor, normalizeColorTheme, useThemeStore } from './store/themeStore'
import { useManagedStore } from './store/managedStoreStore'
import { isImmersive, normalizeDesign } from './storefront/design'
import PushPromptModal from './components/ui/PushPromptModal'
import DealsOptInSync from './components/ui/DealsOptInSync'
import AccountDeletionRestoreModal from './components/ui/AccountDeletionRestoreModal'

const Home = lazy(() => import('./pages/Home'))
const Shop = lazy(() => import('./pages/Shop'))
const Gallery = lazy(() => import('./pages/Gallery'))
const BuyData = lazy(() => import('./pages/BuyData'))
const ProductDetail = lazy(() => import('./pages/ProductDetail'))
const Cart = lazy(() => import('./pages/Cart'))
const Wishlist = lazy(() => import('./pages/Wishlist'))
const Account = lazy(() => import('./pages/Account'))
const Settings = lazy(() => import('./pages/Settings'))
const Privacy = lazy(() => import('./pages/Privacy'))
const Terms = lazy(() => import('./pages/Terms'))
const About = lazy(() => import('./pages/About'))
const ResetPassword = lazy(() => import('./pages/ResetPassword'))
const Feedback = lazy(() => import('./pages/Feedback'))
const Blog = lazy(() => import('./pages/Blog'))
const BlogPost = lazy(() => import('./pages/BlogPost'))
const CustomPage = lazy(() => import('./pages/CustomPage'))
const NotFound = lazy(() => import('./pages/NotFound'))
const StoreFront = lazy(() => import('./pages/store/StoreFront'))
const AuthCallback = lazy(() => import('./pages/AuthCallback'))
import { recordLastVisitedStore } from './lib/authRedirect'

const BecomeMerchant = lazy(() => import('./pages/BecomeMerchant'))
import OfflineGame from './pages/OfflineGame'
const MerchantDashboard = lazy(() => import('./pages/merchant/MerchantDashboard'))
const ImmersiveProduct = lazy(() => import('./storefront/ImmersiveProduct'))
const MerchantDesign = lazy(() => import('./pages/merchant/MerchantDesign'))
const AdminLogin = lazy(() => import('./pages/admin/AdminLogin'))
const AdminDashboard = lazy(() => import('./pages/admin/AdminDashboard'))
const AdminProducts = lazy(() => import('./pages/admin/AdminProducts'))
const AdminProductForm = lazy(() => import('./pages/admin/AdminProductForm'))
const AdminCategories = lazy(() => import('./pages/admin/AdminCategories'))
const AdminOrders = lazy(() => import('./pages/admin/AdminOrders'))
const AdminSettings = lazy(() => import('./pages/admin/AdminSettings'))
const AdminReviews = lazy(() => import('./pages/admin/AdminReviews'))
const AdminApprovals = lazy(() => import('./pages/admin/AdminApprovals'))
const AdminSubscribers = lazy(() => import('./pages/admin/AdminSubscribers'))
const AdminDiscounts = lazy(() => import('./pages/admin/AdminDiscounts'))
const AdminPriceRanges = lazy(() => import('./pages/admin/AdminPriceRanges'))
const AdminInventory = lazy(() => import('./pages/admin/AdminInventory'))
const AdminPages = lazy(() => import('./pages/admin/AdminPages'))
const AdminBlog = lazy(() => import('./pages/admin/AdminBlog'))
const AdminBlogForm = lazy(() => import('./pages/admin/AdminBlogForm'))

const qc = new QueryClient({ defaultOptions: { queries: { staleTime: 1000 * 60 * 5 } } })


// ─── Route Guards ────────────────────────────────────────────────────────────

/** Shared helper: checks if the current user owns a store */
async function checkUserStore(userId: string): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from('stores')
      .select('id')
      .eq('owner_id', userId)
      .maybeSingle()
    return !!data && !error
  } catch {
    return false
  }
}

function AdminProtectedRoute({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [hasStore, setHasStore] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    let unsubscribe: (() => void) | undefined

    const checkAccess = async (currentSession: Session | null) => {
      if (!mounted) return
      setSession(currentSession)

      if (!currentSession?.user) {
        setHasStore(false)
        setLoading(false)
        return
      }

      const isAdmin = currentSession.user.app_metadata?.role === 'admin'
      if (isAdmin) {
        setHasStore(true)
        setLoading(false)
        return
      }

      const has = await checkUserStore(currentSession.user.id)
      if (mounted) setHasStore(has)
      if (mounted) setLoading(false)
    }

    supabase.auth.getSession().then(({ data }) => checkAccess(data.session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => {
      // Defer: calling Supabase inside this callback can deadlock the auth
      // lock (documented supabase-js pitfall), leaving the loader stuck.
      setTimeout(() => checkAccess(s), 0)
    })
    unsubscribe = () => subscription.unsubscribe()

    return () => {
      mounted = false
      unsubscribe?.()
    }
  }, [])

  if (loading) return <ShopLoader />
  if (!session) return <Navigate to="/admin/login" replace />

  const isAdmin = session.user.app_metadata?.role === 'admin'
  if (!isAdmin && !hasStore) {
    return <Navigate to="/admin/login" replace state={{ error: 'unauthorized' }} />
  }

  return <>{children}</>
}

/** Guards /merchant routes — user must own a store (doesn't need to be platform admin) */
function MerchantProtectedRoute({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [hasStore, setHasStore] = useState(false)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    let unsubscribe: (() => void) | undefined

    const checkAccess = async (currentSession: Session | null) => {
      if (!mounted) return
      setSession(currentSession)

      if (!currentSession?.user) {
        setLoading(false)
        return
      }

      // Platform admins may open merchant screens to run a client's store.
      const has = currentSession.user.app_metadata?.role === 'admin'
        ? true
        : await checkUserStore(currentSession.user.id)
      if (mounted) setHasStore(has)
      if (mounted) setLoading(false)
    }

    supabase.auth.getSession().then(({ data }) => checkAccess(data.session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => {
      // Defer: calling Supabase inside this callback can deadlock the auth
      // lock (documented supabase-js pitfall), leaving the loader stuck.
      setTimeout(() => checkAccess(s), 0)
    })
    unsubscribe = () => subscription.unsubscribe()

    return () => {
      mounted = false
      unsubscribe?.()
    }
  }, [])

  if (loading) return <ShopLoader />
  if (!session) return <Navigate to="/" replace />
  if (!hasStore) return <Navigate to="/sell" replace />

  return <>{children}</>
}

/** Guards admin-only routes — user must be logged in and have app_metadata.role === 'admin' */
function AdminOnlyRoute({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let mounted = true
    let unsubscribe: (() => void) | undefined

    const checkAccess = (currentSession: Session | null) => {
      if (!mounted) return
      setSession(currentSession)
      setLoading(false)
    }

    supabase.auth.getSession().then(({ data }) => checkAccess(data.session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_e, s) => {
      // Defer: calling Supabase inside this callback can deadlock the auth
      // lock (documented supabase-js pitfall), leaving the loader stuck.
      setTimeout(() => checkAccess(s), 0)
    })
    unsubscribe = () => subscription.unsubscribe()

    return () => {
      mounted = false
      unsubscribe?.()
    }
  }, [])

  if (loading) return <ShopLoader />
  if (!session) return <Navigate to="/admin/login" replace />

  const isAdmin = session.user.app_metadata?.role === 'admin'
  if (!isAdmin) {
    return <Navigate to="/merchant" replace />
  }

  return <>{children}</>
}

function StorefrontLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const signInOpen = useSignInStore(s => s.open)
  const closeSignIn = useSignInStore(s => s.closeModal)
  const signInReason = useSignInStore(s => s.reason)
  const constraintsRef = useRef(null)
  const settings = useStoreSettings()
  const { user } = useCustomerSession()
  const isAdmin = user?.app_metadata?.role === 'admin'

  if (settings.maintenance_mode && !isAdmin) {
    return (
      <div className="flex flex-col min-h-dvh bg-gradient-to-br from-[#100609] via-[#0f0a05] to-[#000] text-white overflow-hidden relative font-sans">
        <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-brand-400/5 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] rounded-full bg-brand-400/5 blur-[120px] pointer-events-none" />
        
        <div className="flex-1 flex flex-col items-center justify-center px-4 py-16 relative z-10">
          <div className="max-w-md w-full text-center space-y-8 glass border border-brand-400/10 p-8 sm:p-10 rounded-3xl shadow-2xl backdrop-blur-md">
            {/* Logo / Icon */}
            <div className="flex justify-center">
              {settings.logo_url ? (
                <div className="relative group">
                  <img 
                    src={settings.logo_url} 
                    alt={settings.store_name} 
                    className="w-24 h-24 rounded-3xl object-cover border-2 border-brand-400/20 shadow-lg group-hover:scale-105 transition-transform duration-300"
                  />
                  <div className="absolute inset-0 rounded-3xl bg-brand-400/10 animate-pulse pointer-events-none" />
                </div>
              ) : (
                <div className="w-20 h-20 rounded-3xl bg-brand-400/10 border border-brand-400/20 flex items-center justify-center text-brand-400">
                  <Store size={38} />
                </div>
              )}
            </div>

            {/* Title & Badge */}
            <div className="space-y-3">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-brand-400/10 text-brand-400 border border-brand-400/25">
                <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-ping" />
                Under Maintenance
              </span>
              <h1 className="text-3xl font-display font-bold tracking-tight text-white">
                {settings.store_name}
              </h1>
              {settings.tagline && (
                <p className="text-white/40 text-xs tracking-wide">
                  {settings.tagline}
                </p>
              )}
            </div>

            {/* Message Body */}
            <div className="bg-white/5 border border-white/10 rounded-2xl p-5 text-sm text-gray-300 leading-relaxed font-normal">
              {settings.maintenance_message || "We're currently polishing our storefront to serve you better. Please check back soon!"}
            </div>

            {/* Operating Hours or Contact */}
            {settings.whatsapp_number && (
              <div className="pt-2">
                <a
                  href={`https://wa.me/${toWhatsAppNumber(settings.whatsapp_number)}?text=${encodeURIComponent("Hello, I am inquiring about store reopening.")}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-2 w-full py-3.5 px-6 rounded-2xl bg-[#25D366] hover:bg-[#20bd5a] text-white font-bold text-sm shadow-lg shadow-[#25D366]/20 transition-all hover:scale-[1.02] active:scale-95"
                >
                  <MessageCircle size={18} />
                  Contact Us on WhatsApp
                </a>
              </div>
            )}

            <div className="pt-4 border-t border-white/5 text-[11px] text-white/30">
              Admin? <Link to="/admin/login" className="text-brand-400 hover:underline">Log in to dashboard</Link>
            </div>
          </div>
        </div>
      </div>
    )
  }

  const isAppView = [
    '/account',
    '/cart',
    '/wishlist',
    '/settings',
    '/reset-password',
    '/feedback',
    '/offline-game',
    '/gallery'
  ].some(path => location.pathname === path || location.pathname.startsWith('/account/'))

  return (
    <div ref={constraintsRef} className="flex flex-col min-h-dvh overflow-x-hidden relative">
      <AnnouncementBanner />
      <Navbar />
      <div className="pt-20 flex flex-col flex-1 relative overflow-x-hidden">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            // Account sections swap inside one page (the rail stays put), so they share a key
            key={location.pathname.startsWith('/account/') ? '/account' : location.pathname}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="flex flex-col flex-1 w-full"
          >
            {children}
          </motion.div>
        </AnimatePresence>
      </div>
      {!isAppView && <Footer />}
      <BottomNav />

      <SignInModal open={signInOpen} onClose={closeSignIn} reason={signInReason ?? undefined} />
      <OfflineIndicator />
      <ToastContainer />
      <PWAInstallPrompt />
      {/* Smart app review prompt — only on platform layer, never on merchant storefronts */}
      <AppReviewPrompt />
    </div>
  )
}

interface StoreDetails {
  id: string
  name: string
  slug: string
  logo_url: string | null
  hero_images: string[]
  tagline: string | null
  social_instagram: string | null
  social_tiktok: string | null
  social_facebook: string | null
  whatsapp_number: string | null
  owner_id: string | null
  settings: Record<string, any>
  minimum_order_amount?: number
  maintenance_mode?: boolean
  maintenance_message?: string | null
  operating_hours?: string | null
  theme_color?: string
  delivery_fee?: number | null
  design?: unknown
}

/**
 * MerchantStorefrontLayout — completely isolated tenant surface.
 *
 * Uses StoreNavbar + StoreBottomNav + StoreFooter instead of the platform
 * equivalents. Nothing here links to /shop or / except the one deliberate
 * "Browse Marketplace" escape hatch in StoreFooter.
 *
 * Now wraps everything in the StoreContext.Provider, carrying the store context
 * across all merchant subpaths (/s/:storeSlug, /s/:storeSlug/product/:id, /s/:storeSlug/cart, etc.).
 */
function MerchantStorefrontLayout({ children }: { children: React.ReactNode }) {
  const { storeSlug } = useParams<{ storeSlug: string }>()
  const signInOpen = useSignInStore(s => s.open)
  const closeSignIn = useSignInStore(s => s.closeModal)
  const signInReason = useSignInStore(s => s.reason)

  const { data: store, isLoading, isError, error: storeError, refetch } = useQuery<StoreDetails>({
    queryKey: ['store', storeSlug],
    queryFn: async () => {
      // 10-second timeout — prevents the spinner from hanging forever if
      // Supabase is slow to respond (cold start, network hiccup, RLS eval).
      const controller = new AbortController()
      const timeoutId = setTimeout(() => controller.abort(), 10_000)
      try {
        const { data, error } = await supabase
          .from('stores')
          .select('*')
          .eq('slug', storeSlug)
          .abortSignal(controller.signal)
          .single()
        if (error) throw error
        if (!data) throw new Error('NOT_FOUND')
        return data
      } finally {
        clearTimeout(timeoutId)
      }
    },
    enabled: !!storeSlug,
    retry: 2,
    retryDelay: 1500,
    // Keep previous data visible while refetching so the storefront
    // doesn't flash a spinner on background refetches.
    staleTime: 1000 * 60 * 5,
  })

  // Dynamically overwrite PWA manifest for THIS merchant storefront
  useDynamicPWA(
    store
      ? {
          name: store.name,
          shortName: store.name,
          startUrl: `/s/${store.slug}`,
          iconUrl: store.logo_url || undefined,
        }
      : null
  )

  const { user } = useCustomerSession()
  const location = useLocation()
  const mode = useThemeStore(s => s.mode)

  useEffect(() => {
    if (storeSlug) {
      recordLastVisitedStore(storeSlug)
    }
  }, [storeSlug])

  const managedId = useManagedStore(s => s.store?.id)
  // An admin running this store for a client sees it as its owner does.
  const isOwner = !!user?.id && !!store && (user.id === store.owner_id
    || (user.app_metadata?.role === 'admin' && managedId === store.id))
  const merchantThemeColor = normalizeColorTheme(store?.theme_color)

  const ctxValue: StoreContextValue = store ? {
    storeSlug: store.slug,
    storeId: store.id,
    storeName: store.name,
    logoUrl: store.logo_url,
    tagline: store.tagline,
    socialInstagram: store.social_instagram,
    socialTiktok: store.social_tiktok,
    socialFacebook: store.social_facebook,
    whatsappNumber: store.whatsapp_number,
    ownerId: store.owner_id,
    heroImages: store.hero_images || [],
    settings: store.settings || {},
    minimumOrderAmount: Number(store.minimum_order_amount) || 0,
    maintenanceMode: !!store.maintenance_mode,
    maintenanceMessage: store.maintenance_message || null,
    operatingHours: store.operating_hours || null,
    deliveryFee: store.delivery_fee ?? null,
    design: normalizeDesign(store.design),
  } : {
    storeSlug: '',
    storeId: '',
    storeName: '',
    logoUrl: null,
    tagline: null,
    socialInstagram: null,
    socialTiktok: null,
    socialFacebook: null,
    whatsappNumber: null,
    ownerId: null,
    heroImages: [],
    settings: {},
    minimumOrderAmount: 0,
    maintenanceMode: false,
    maintenanceMessage: null,
    operatingHours: null,
    deliveryFee: null,
    design: null,
  }

  useEffect(() => {
    if (store?.theme_color) {
      applyTheme(merchantThemeColor, mode)
    }
    return () => {
      applyTheme(initialColor(), mode)
    }
  }, [merchantThemeColor, mode])

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center min-h-[60vh]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-400 mx-auto mb-4" />
          <p className="text-gray-500 text-sm">Opening storefront...</p>
        </div>
      </div>
    )
  }

  if (isError || !store) {
    // Distinguish between "not found" (PGRST116 = no rows, or explicit NOT_FOUND)
    // and a network/timeout failure so we can show the right message.
    const errMsg = storeError instanceof Error ? storeError.message : String(storeError ?? '')
    const isAborted = errMsg.includes('AbortError') || errMsg.includes('abort') || errMsg.includes('signal')
    const isNotFound =
      errMsg === 'NOT_FOUND' ||
      errMsg.includes('PGRST116') ||
      errMsg.includes('JSON object requested') ||
      errMsg.includes('0 rows')

    return (
      <div className="flex-1 flex items-center justify-center min-h-[60vh] px-4">
        <div className="text-center max-w-sm">
          <Store size={48} className="text-gray-300 mx-auto mb-4" />
          {isNotFound ? (
            <>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Store Not Found</h2>
              <p className="text-gray-500 text-sm mb-6">
                The storefront you're looking for doesn't exist or may have been removed.
              </p>
            </>
          ) : isAborted ? (
            <>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Store Unavailable</h2>
              <p className="text-gray-500 text-sm mb-6">
                The request timed out. This is usually a temporary issue — please try again.
              </p>
            </>
          ) : (
            <>
              <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">Failed to Load</h2>
              <p className="text-gray-500 text-sm mb-6">
                Something went wrong loading this storefront. Check your connection and try again.
              </p>
            </>
          )}
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            {!isNotFound && (
              <button
                type="button"
                onClick={() => refetch()}
                className="inline-block bg-brand-400 hover:bg-brand-500 text-white font-semibold px-6 py-2.5 rounded-xl text-sm transition-colors shadow-sm"
              >
                Try Again
              </button>
            )}
            <Link
              to="/"
              className="inline-block border border-gray-200 dark:border-white/10 hover:border-brand-400/40 text-gray-700 dark:text-gray-300 font-semibold px-6 py-2.5 rounded-xl text-sm transition-colors"
            >
              Go to Marketplace
            </Link>
          </div>
        </div>
      </div>
    )
  }


  if (store.maintenance_mode && !isOwner) {
    return (
      <StoreContext.Provider value={ctxValue}>
        <div className="flex flex-col min-h-dvh bg-gradient-to-br from-[#100609] via-[#0f0a05] to-[#000] text-white overflow-hidden relative font-sans">
          {/* Decorative glowing ambient backdrops */}
          <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] rounded-full bg-brand-400/5 blur-[120px] pointer-events-none" />
          <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] rounded-full bg-brand-400/5 blur-[120px] pointer-events-none" />
          
          <div className="flex-1 flex flex-col items-center justify-center px-4 py-16 relative z-10">
            <div className="max-w-md w-full text-center space-y-8 glass border border-brand-400/10 p-8 sm:p-10 rounded-3xl shadow-2xl backdrop-blur-md">
              {/* Logo / Icon */}
              <div className="flex justify-center">
                {store.logo_url ? (
                  <div className="relative group">
                    <img 
                      src={store.logo_url} 
                      alt={store.name} 
                      className="w-24 h-24 rounded-3xl object-cover border-2 border-brand-400/20 shadow-lg group-hover:scale-105 transition-transform duration-300"
                    />
                    <div className="absolute inset-0 rounded-3xl bg-brand-400/10 animate-pulse pointer-events-none" />
                  </div>
                ) : (
                  <div className="w-20 h-20 rounded-3xl bg-brand-400/10 border border-brand-400/20 flex items-center justify-center text-brand-400">
                    <Store size={38} />
                  </div>
                )}
              </div>

              {/* Title & Badge */}
              <div className="space-y-3">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-widest bg-brand-400/10 text-brand-400 border border-brand-400/25">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-ping" />
                  Under Maintenance
                </span>
                <h1 className="text-3xl font-display font-bold tracking-tight text-white">
                  {store.name}
                </h1>
                {store.tagline && (
                  <p className="text-white/40 text-xs tracking-wide">
                    {store.tagline}
                  </p>
                )}
              </div>

              {/* Message */}
              <div className="py-4 px-5 bg-white/[0.02] border border-white/[0.04] rounded-2xl">
                <p className="text-white/70 text-sm leading-relaxed font-light">
                  {store.maintenance_message || "We're currently polishing our storefront to serve you better. Please check back soon!"}
                </p>
              </div>

              {/* Actions & Escapes */}
              <div className="space-y-4 pt-2">
                {store.whatsapp_number && (
                  <a
                    href={`https://wa.me/${toWhatsAppNumber(store.whatsapp_number)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary w-full justify-center py-3.5 text-sm flex items-center gap-2 rounded-xl"
                  >
                    Contact Vendor on WhatsApp
                  </a>
                )}
                <Link
                  to="/"
                  className="btn-ghost w-full justify-center py-3 text-xs text-white/50 hover:text-white flex items-center gap-1.5 rounded-xl border border-white/5 hover:border-white/10 transition-all"
                >
                  Return to Marketplace
                </Link>
              </div>
            </div>
          </div>
          
          {/* Minimal footer */}
          <div className="py-6 text-center text-[10px] text-white/20 border-t border-white/[0.03] relative z-10">
            &copy; {new Date().getFullYear()} {store.name}. Powered by Catalog.
          </div>
        </div>
      </StoreContext.Provider>
    )
  }

  const isMerchantAppView = [
    '/cart',
    '/wishlist',
  ].some(suffix => location.pathname.endsWith(suffix))

  // Glass-style templates draw their own header, tab bar and footer.
  if (!isMerchantAppView && ctxValue.design && isImmersive(ctxValue.design.template)) {
    return (
      <StoreContext.Provider value={ctxValue}>
        {children}
        <SignInModal open={signInOpen} onClose={closeSignIn} reason={signInReason ?? undefined} />
        <ToastContainer />
      </StoreContext.Provider>
    )
  }

  return (
    <StoreContext.Provider value={ctxValue}>
      <div className="flex flex-col min-h-dvh overflow-x-hidden">
        <StoreNavbar />
        <div className="pt-20 flex flex-col flex-1 relative overflow-x-hidden">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={location.pathname}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="flex flex-col flex-1 w-full"
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </div>
        {!isMerchantAppView && <StoreFooter />}
        <StoreBottomNav />
        <SignInModal open={signInOpen} onClose={closeSignIn} reason={signInReason ?? undefined} />
        <ToastContainer />
      </div>
    </StoreContext.Provider>
  )

}

/** A shop's product page: glass-style templates bring their own, others use the standard one. */
function StoreProduct() {
  const { design } = useStoreContext()
  return design && isImmersive(design.template) ? <ImmersiveProduct design={design} /> : <ProductDetail />
}

function AnimatedRoutes() {
  const location = useLocation()
  return (
    <>
      <ScrollToTop />
      <Routes location={location}>
        {/* Storefront */}
        <Route path="/" element={<StorefrontLayout><Home /></StorefrontLayout>} />
        <Route path="/shop" element={<StorefrontLayout><Shop /></StorefrontLayout>} />
        <Route path="/shop/:parentSlug" element={<StorefrontLayout><Shop /></StorefrontLayout>} />
        <Route path="/shop/:parentSlug/:subSlug" element={<StorefrontLayout><Shop /></StorefrontLayout>} />
        <Route path="/gallery" element={<StorefrontLayout><Gallery /></StorefrontLayout>} />
        <Route path="/data" element={<StorefrontLayout><BuyData /></StorefrontLayout>} />
        <Route path="/product/:id" element={<StorefrontLayout><ProductDetail /></StorefrontLayout>} />
        <Route path="/cart" element={<StorefrontLayout><Cart /></StorefrontLayout>} />
        <Route path="/wishlist" element={<StorefrontLayout><Wishlist /></StorefrontLayout>} />
        <Route path="/account" element={<StorefrontLayout><Account /></StorefrontLayout>} />
        <Route path="/account/:section" element={<StorefrontLayout><Account /></StorefrontLayout>} />
        <Route path="/settings" element={<StorefrontLayout><Settings /></StorefrontLayout>} />
        <Route path="/privacy" element={<StorefrontLayout><Privacy /></StorefrontLayout>} />
        <Route path="/terms" element={<StorefrontLayout><Terms /></StorefrontLayout>} />
        <Route path="/about" element={<StorefrontLayout><About /></StorefrontLayout>} />
        <Route path="/faq" element={<StorefrontLayout><CustomPage forcedSlug="faq" /></StorefrontLayout>} />
        <Route path="/p/:slug" element={<StorefrontLayout><CustomPage /></StorefrontLayout>} />
        <Route path="/blog" element={<StorefrontLayout><Blog /></StorefrontLayout>} />
        <Route path="/blog/:slug" element={<StorefrontLayout><BlogPost /></StorefrontLayout>} />
        <Route path="/reset-password" element={<StorefrontLayout><ResetPassword /></StorefrontLayout>} />
        <Route path="/feedback" element={<StorefrontLayout><Feedback /></StorefrontLayout>} />
        {/* Merchant storefronts — fully isolated tenant surface, no global nav */}
        <Route path="/s/:storeSlug" element={<MerchantStorefrontLayout><StoreFront /></MerchantStorefrontLayout>} />
        <Route path="/s/:storeSlug/product/:id" element={<MerchantStorefrontLayout><StoreProduct /></MerchantStorefrontLayout>} />
        <Route path="/s/:storeSlug/cart" element={<MerchantStorefrontLayout><Cart /></MerchantStorefrontLayout>} />
        <Route path="/s/:storeSlug/wishlist" element={<MerchantStorefrontLayout><Wishlist /></MerchantStorefrontLayout>} />
        <Route path="/sell" element={<StorefrontLayout><BecomeMerchant /></StorefrontLayout>} />
        <Route path="/offline-game" element={<OfflineGame />} />

        {/* Auth callback for email confirmation, magic links, and OAuth */}
        <Route path="/auth/callback" element={<AuthCallback />} />

        {/* Merchant dashboard — scoped to store owner, not platform admin */}
        <Route path="/merchant" element={<MerchantProtectedRoute><MerchantDashboard /></MerchantProtectedRoute>} />
        <Route path="/merchant/design" element={<MerchantProtectedRoute><MerchantDesign /></MerchantProtectedRoute>} />
        <Route path="/dashboard" element={<MerchantProtectedRoute><MerchantDashboard /></MerchantProtectedRoute>} />

        {/* Admin */}
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route path="/admin" element={<AdminProtectedRoute><AdminDashboard /></AdminProtectedRoute>} />
        <Route path="/admin/products" element={<AdminProtectedRoute><AdminProducts /></AdminProtectedRoute>} />
        <Route path="/admin/categories" element={<AdminOnlyRoute><AdminCategories /></AdminOnlyRoute>} />
        <Route path="/admin/inventory" element={<AdminProtectedRoute><AdminInventory /></AdminProtectedRoute>} />
        <Route path="/admin/products/new" element={<AdminProtectedRoute><AdminProductForm /></AdminProtectedRoute>} />
        <Route path="/admin/products/:id/edit" element={<AdminProtectedRoute><AdminProductForm /></AdminProtectedRoute>} />
        <Route path="/admin/approvals" element={<AdminOnlyRoute><AdminApprovals /></AdminOnlyRoute>} />
        <Route path="/admin/orders" element={<AdminProtectedRoute><AdminOrders /></AdminProtectedRoute>} />
        <Route path="/admin/discounts" element={<AdminProtectedRoute><AdminDiscounts /></AdminProtectedRoute>} />
        <Route path="/admin/price-ranges" element={<AdminOnlyRoute><AdminPriceRanges /></AdminOnlyRoute>} />
        <Route path="/admin/blog" element={<AdminOnlyRoute><AdminBlog /></AdminOnlyRoute>} />
        <Route path="/admin/blog/new" element={<AdminOnlyRoute><AdminBlogForm /></AdminOnlyRoute>} />
        <Route path="/admin/blog/:id/edit" element={<AdminOnlyRoute><AdminBlogForm /></AdminOnlyRoute>} />
        <Route path="/admin/pages" element={<AdminOnlyRoute><AdminPages /></AdminOnlyRoute>} />
        <Route path="/admin/reviews" element={<AdminProtectedRoute><AdminReviews /></AdminProtectedRoute>} />
        <Route path="/admin/settings" element={<AdminProtectedRoute><AdminSettings /></AdminProtectedRoute>} />
        <Route path="/admin/subscribers" element={<AdminOnlyRoute><AdminSubscribers /></AdminOnlyRoute>} />


        {/* Catch all — 404 */}
        <Route path="*" element={<StorefrontLayout><NotFound /></StorefrontLayout>} />

      </Routes>
    </>
  )
}

export default function App() {
  useEffect(() => {
    // Only run on the browser side (avoid double tracking in strict mode if possible, but fine for now)
    trackSession()

    let mounted = true
    let removeChannel: (() => void) | undefined

    const timer = window.setTimeout(() => {
      if (!mounted) return
      const channel = supabase
        .channel('store-settings-live')
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: 'store_settings' },
          () => qc.invalidateQueries({ queryKey: ['store-settings'] })
        )
        .subscribe()
      removeChannel = () => {
        supabase.removeChannel(channel)
      }
    }, 3000)

    return () => {
      mounted = false
      window.clearTimeout(timer)
      removeChannel?.()
    }
  }, [])

  // Anonymous visit tracking hook
  useEffect(() => {
    const logVisit = async () => {
      try {
        const isLogged = sessionStorage.getItem('logged_visit')
        if (isLogged) return

        let sessionId = sessionStorage.getItem('tab_session_id')
        if (!sessionId) {
          sessionId = crypto.randomUUID()
          sessionStorage.setItem('tab_session_id', sessionId)
        }

        const { error } = await supabase.from('visits').insert({
          session_id: sessionId
        })
        if (!error) {
          sessionStorage.setItem('logged_visit', 'true')
        }
      } catch (err) {
        console.error('Error logging visit:', err)
      }
    }
    logVisit()
  }, [])

  // Offline orders sync listener
  useEffect(() => {
    syncOfflineOrders()
    const handleOnline = () => syncOfflineOrders()
    window.addEventListener('online', handleOnline)
    return () => window.removeEventListener('online', handleOnline)
  }, [])

  const [toasterPosition, setToasterPosition] = useState<'top-center' | 'top-right'>('top-center')

  useEffect(() => {
    const updatePosition = () => {
      setToasterPosition(window.innerWidth >= 768 ? 'top-right' : 'top-center')
    }
    updatePosition()
    window.addEventListener('resize', updatePosition)
    return () => window.removeEventListener('resize', updatePosition)
  }, [])

  return (
    <QueryClientProvider client={qc}>
      <Toaster position={toasterPosition} richColors />
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <NewArrivalsListener />
        <CartSync />
        <WishlistSync />
        <ScrollToTopButton />
        <Suspense
          fallback={<ShopLoader />}
        >
          <AnimatedRoutes />
        </Suspense>
        <PushPromptModal />
        <DealsOptInSync />
        <AccountDeletionRestoreModal />
      </BrowserRouter>
    </QueryClientProvider>
  )
}
