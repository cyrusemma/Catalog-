/**
 * MerchantDashboard — Scoped merchant admin surface
 *
 * Only shows data belonging to this merchant's store. Never leaks platform-level
 * data. Mirrors the Shopify mental model: this is the merchant's own "admin"
 * that is entirely separate from the platform admin (/admin).
 */
import { useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { toast } from 'sonner'
import { useQuery } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import {
  Storefront,
  Package,
  ShoppingBag,
  Star,
  Copy,
  Check,
  ArrowSquareOut,
  Gear,
  SignOut,
  ChartBar,
  Warning,
  ArrowRight,
  ShareNetwork,
  UsersThree,
  UserList,
  PaintBrush,
} from '@phosphor-icons/react'
import { supabase } from '../../lib/supabase'
import { useCurrencyFormatter } from '../../hooks/useCurrencyFormatter'
import { useMerchantScope } from '../../hooks/useMerchantScope'
import { useManagedStore } from '../../store/managedStoreStore'
import ManagingBanner from '../../components/admin/ManagingBanner'
import { normalizeDesign } from '../../storefront/design'
import { findSampleText, isDefaultTagline } from '../../storefront/sampleText'

interface MerchantStore {
  id: string
  name: string
  slug: string
  logo_url: string | null
  tagline: string | null
  approval_status?: string
  created_at: string
  design?: unknown
}

// ─── Copy Store Link ─────────────────────────────────────────────────────────

function CopyStoreLinkRow({ slug }: { slug: string }) {
  const [copied, setCopied] = useState(false)
  const url = `${window.location.origin}/s/${slug}`

  const handleCopy = async () => {
    try { await navigator.clipboard.writeText(url) } catch { /* ignore */ }
    setCopied(true)
    toast.success('Store link copied to clipboard!')
    setTimeout(() => setCopied(false), 2500)
  }

  return (
    <div className="flex items-center gap-3 bg-brand-400/10 border border-brand-400/20 rounded-2xl px-4 py-3">
      <div className="flex-1 min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-brand-400 mb-0.5">
          Your store link
        </p>
        <p className="text-sm text-dark-800/70 dark:text-white/60 font-mono truncate">{url}</p>
      </div>
      <div className="flex items-center gap-2 flex-shrink-0">
        <a
          href={`/s/${slug}`}
          target="_blank"
          rel="noreferrer"
          className="w-8 h-8 rounded-xl flex items-center justify-center text-dark-800/50 dark:text-white/40 hover:text-brand-400 transition-colors"
          title="Open store"
        >
          <ArrowSquareOut size={16} />
        </a>
        <button
          type="button"
          onClick={handleCopy}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
            copied
              ? 'bg-green-500 text-white'
              : 'bg-brand-400 hover:bg-brand-500 text-white shadow-sm'
          }`}
        >
          {copied ? <Check size={12} /> : <Copy size={12} />}
          {copied ? 'Copied!' : 'Copy'}
        </button>
      </div>
    </div>
  )
}

// ─── Stat Card ───────────────────────────────────────────────────────────────

function StatCard({
  label,
  value,
  icon: Icon,
  color,
}: {
  label: string
  value: number | string
  icon: React.ElementType
  color: string
}) {
  return (
    <motion.div 
      whileHover={{ scale: 1.02, y: -2 }}
      className="card p-5 flex items-center gap-4 relative overflow-hidden group border border-cream-200/50 dark:border-white/5"
    >
      <div className={`absolute -right-6 -top-6 w-24 h-24 ${color} opacity-10 rounded-full blur-2xl group-hover:opacity-20 transition-opacity`} />
      <div className={`w-12 h-12 rounded-2xl ${color} flex items-center justify-center flex-shrink-0 shadow-sm`}>
        <Icon size={22} weight="duotone" className="text-white" />
      </div>
      <div className="relative z-10">
        <p className="text-2xl font-display font-bold text-dark-800 dark:text-white">
          <motion.span
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="inline-block"
          >
            {value}
          </motion.span>
        </p>
        <p className="text-xs text-dark-800/50 dark:text-white/40 font-medium mt-0.5">{label}</p>
      </div>
    </motion.div>
  )
}

// ─── Main Dashboard ──────────────────────────────────────────────────────────

export default function MerchantDashboard() {
  const formatPrice = useCurrencyFormatter()
  const scope = useMerchantScope()
  const stopManaging = useManagedStore(s => s.stop)

  const { data: store, isLoading: storeLoading } = useQuery<MerchantStore>({
    queryKey: ['merchant-store', scope.key],
    queryFn: async () => {
      const { data, error } = await scope
        .scope(supabase.from('stores').select('*'))
        .single()
      if (error) throw error
      return data
    },
    enabled: !!scope.key,
  })

  const { data: products, isLoading: productsLoading } = useQuery({
    queryKey: ['merchant-products', store?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('products')
        .select('id, title, selling_price, images, is_published, stock_status, approval_status, created_at')
        .eq('store_id', store!.id)
        .order('created_at', { ascending: false })
      if (error) throw error
      return data || []
    },
    enabled: !!store?.id,
  })

  const { data: orders } = useQuery({
    queryKey: ['merchant-orders', store?.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('orders')
        .select('id, status, total, created_at')
        .eq('store_id', store!.id)
        .order('created_at', { ascending: false })
        .limit(5)
      if (error) throw error
      return data || []
    },
    enabled: !!store?.id,
  })

  const { data: pendingReviews } = useQuery({
    queryKey: ['merchant-pending-reviews', store?.id],
    queryFn: async () => {
      const { count } = await supabase
        .from('product_reviews')
        .select('id', { count: 'exact', head: true })
        .eq('store_id', store!.id)
        .eq('status', 'pending')
      return count ?? 0
    },
    enabled: !!store?.id,
  })

  // Follower count — how many profiles include this store id in followed_stores
  const { data: followerCount } = useQuery({
    queryKey: ['merchant-follower-count', store?.id],
    queryFn: async () => {
      const { count } = await supabase
        .from('profiles')
        .select('id', { count: 'exact', head: true })
        .contains('followed_stores', [store!.id])
      return count ?? 0
    },
    enabled: !!store?.id,
  })

  // Fetch follower profiles (display names + avatars) — up to 10
  const { data: followerProfiles } = useQuery({
    queryKey: ['merchant-followers', store?.id],
    queryFn: async () => {
      const { data } = await supabase
        .from('profiles')
        .select('id, display_name, avatar_url, email')
        .contains('followed_stores', [store!.id])
        .limit(10)
      return data || []
    },
    enabled: !!store?.id && (followerCount ?? 0) > 0,
  })

  const handleSignOut = async () => {
    stopManaging()
    await supabase.auth.signOut()
    window.location.href = '/'
  }

  // A platform admin lands here without a client store picked: send them to pick one.
  if (scope.adminWithoutStore) return <Navigate to="/admin/approvals" replace />

  if (storeLoading || !store) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-brand-400" />
      </div>
    )
  }

  const publishedCount = products?.filter(p => p.is_published).length ?? 0
  const pendingApproval = products?.filter(p => p.approval_status === 'pending').length ?? 0

  return (
    <div className="min-h-screen bg-cream-50 dark:bg-dark-900 overflow-x-hidden">
      <ManagingBanner />
      {/* Decorative background gradients */}
      <div className="fixed top-0 inset-x-0 h-[40vh] bg-gradient-to-b from-brand-400/5 to-transparent pointer-events-none -z-10" />
      <div className="fixed -top-32 -right-32 w-96 h-96 bg-brand-400/20 blur-[100px] rounded-full pointer-events-none -z-10" />
      <div className="fixed top-1/4 -left-32 w-64 h-64 bg-blue-500/10 blur-[80px] rounded-full pointer-events-none -z-10" />

      {/* Header */}
      <motion.header 
        initial={{ y: -20, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="bg-white/80 dark:bg-dark-800/80 backdrop-blur-xl border-b border-cream-200/50 dark:border-white/5 px-4 py-4 sticky top-0 z-50"
      >
        <div className="max-w-4xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-3">
            {store.logo_url ? (
              <img src={store.logo_url} alt={store.name} className="w-10 h-10 rounded-xl object-cover shadow-sm border border-cream-200 dark:border-white/10" />
            ) : (
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-400/20 to-brand-400/5 flex items-center justify-center border border-brand-400/20">
                <Storefront size={20} weight="duotone" className="text-brand-400" />
              </div>
            )}
            <div>
              <h1 className="font-display font-bold text-dark-800 dark:text-white leading-tight">
                {store.name}
              </h1>
              <p className="text-xs text-dark-800/50 dark:text-white/40">Merchant Dashboard</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <a
              href={`/s/${store.slug}`}
              target="_blank"
              rel="noreferrer"
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-brand-400 hover:bg-brand-400/10 transition-colors"
            >
              <ArrowSquareOut size={14} /> View store
            </a>
            <button
              type="button"
              onClick={handleSignOut}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-dark-800/50 dark:text-white/40 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 transition-colors"
              title="Sign out"
            >
              <SignOut size={16} />
            </button>
          </div>
        </div>
      </motion.header>

      <motion.div 
        initial="hidden"
        animate="show"
        variants={{
          hidden: { opacity: 0 },
          show: {
            opacity: 1,
            transition: { staggerChildren: 0.1 }
          }
        }}
        className="max-w-4xl mx-auto px-4 py-8 space-y-8"
      >
        {/* Share link — top of page, high visibility */}
        <CopyStoreLinkRow slug={store.slug} />

        {/* Shop design entry point */}
        <Link
          to={store.design ? '/merchant/design' : '/merchant/design?guide=1'}
          className="flex items-center gap-4 rounded-2xl border border-cream-200 dark:border-white/10 bg-white dark:bg-dark-800 p-4 hover:border-brand-400/40 transition-colors"
        >
          <span className="w-11 h-11 rounded-xl bg-brand-400/15 text-brand-500 dark:text-brand-400 flex items-center justify-center flex-shrink-0">
            <PaintBrush size={22} weight="duotone" />
          </span>
          <span className="flex-1 min-w-0">
            <span className="block font-semibold text-dark-800 dark:text-white">{store.design ? 'Design your shop' : 'Set up your shop page'}</span>
            <span className="block text-sm text-dark-800/60 dark:text-white/55">{store.design
              ? 'Change the look, colours, photos and sections'
              : 'Answer a few questions and add your photos. We build the page for you.'}</span>
          </span>
          <ArrowRight size={18} className="text-dark-800/40 dark:text-white/40 flex-shrink-0" />
        </Link>

        {/* Template sample words still showing on the live shop */}
        {(() => {
          const left = findSampleText(normalizeDesign(store.design)).length + (isDefaultTagline(store.tagline) ? 1 : 0)
          if (left === 0) return null
          return (
            <Link
              to="/merchant/design"
              className="flex items-center gap-4 rounded-2xl border border-amber-300 bg-amber-50 dark:border-amber-400/30 dark:bg-amber-400/10 p-4 hover:border-amber-400 transition-colors"
            >
              <span className="w-11 h-11 rounded-xl bg-amber-400/20 text-amber-700 dark:text-amber-300 flex items-center justify-center flex-shrink-0">
                <Warning size={22} weight="fill" />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block font-semibold text-dark-800 dark:text-white">
                  {left} sample {left === 1 ? 'line is' : 'lines are'} still on your shop
                </span>
                <span className="block text-sm text-dark-800/65 dark:text-white/60">
                  Your template came with example words. Customers see them, so swap them for your own.
                </span>
              </span>
              <ArrowRight size={18} className="text-dark-800/40 dark:text-white/40 flex-shrink-0" />
            </Link>
          )
        })()}

        {/* Onboarding Empty State */}
        {!productsLoading && (!products || products.length === 0) && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-gradient-to-br from-brand-400 to-brand-600 rounded-3xl p-6 sm:p-8 text-white shadow-xl shadow-brand-500/20 relative overflow-hidden"
          >
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
            <div className="relative z-10 max-w-lg">
              <h2 className="text-2xl font-bold font-display mb-2">Welcome to your store, {store.name}! 🚀</h2>
              <p className="text-white/80 text-sm mb-6">You're just a few steps away from making your first sale. Let's get your store set up and ready for customers.</p>
              
              <div className="space-y-3">
                <Link to="/admin/settings" className="flex items-center gap-3 bg-white/10 hover:bg-white/20 p-3 rounded-xl transition-colors backdrop-blur-sm border border-white/10">
                  <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0"><Storefront size={20} weight="fill" /></div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm">1. Customize your profile</p>
                    <p className="text-white/60 text-xs truncate">Add a logo, banner, and contact details</p>
                  </div>
                  <ArrowRight size={16} className="text-white/50" />
                </Link>
                
                <Link to="/admin/products/new" className="flex items-center gap-3 bg-white text-brand-600 hover:bg-white/90 p-3 rounded-xl transition-colors shadow-sm">
                  <div className="w-10 h-10 rounded-full bg-brand-100 flex items-center justify-center flex-shrink-0"><Package size={20} weight="fill" /></div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm">2. Add your first product</p>
                    <p className="text-brand-600/60 text-xs truncate">Upload images, set pricing and stock</p>
                  </div>
                  <ArrowRight size={16} className="text-brand-400" />
                </Link>
                
                <div className="flex items-center gap-3 bg-white/10 p-3 rounded-xl backdrop-blur-sm border border-white/10 opacity-70">
                  <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0"><ShareNetwork size={20} weight="fill" /></div>
                  <div className="flex-1 min-w-0">
                    <p className="font-bold text-sm">3. Share with the world</p>
                    <p className="text-white/60 text-xs truncate">Post your store link on social media</p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}

        {/* Pending review alert */}
        {(pendingReviews ?? 0) > 0 && (
          <div className="flex items-center gap-3 bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/30 rounded-2xl px-4 py-3">
            <Warning size={18} className="text-amber-500 flex-shrink-0" />
            <p className="text-sm text-amber-700 dark:text-amber-400 flex-1">
              <span className="font-semibold">{pendingReviews} review{(pendingReviews ?? 0) > 1 ? 's' : ''}</span> awaiting your approval.
            </p>
            <Link
              to="/admin/reviews"
              className="text-xs font-semibold text-amber-600 dark:text-amber-400 hover:underline"
            >
              Review →
            </Link>
          </div>
        )}

        <motion.section variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}>
          <h2 className="text-sm font-bold uppercase tracking-wider text-dark-800/50 dark:text-white/40 mb-4 flex items-center gap-2">
            <ChartBar size={16} weight="duotone" /> Overview
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <StatCard
              label="Total Products"
              value={products?.length ?? 0}
              icon={Package}
              color="bg-gradient-to-br from-brand-400 to-brand-500"
            />
            <StatCard
              label="Published"
              value={publishedCount}
              icon={Check}
              color="bg-gradient-to-br from-green-400 to-green-500"
            />
            <StatCard
              label="Pending Approval"
              value={pendingApproval}
              icon={Star}
              color="bg-gradient-to-br from-amber-400 to-amber-500"
            />
            <StatCard
              label="Followers"
              value={followerCount ?? 0}
              icon={UsersThree}
              color="bg-gradient-to-br from-purple-400 to-purple-500"
            />
          </div>
        </motion.section>

        {/* Recent products */}
        <motion.section variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-dark-800/50 dark:text-white/40 flex items-center gap-2">
              <Package size={16} weight="duotone" /> Your Products
            </h2>
            <Link
              to="/admin/products"
              className="text-xs font-semibold text-brand-400 hover:text-brand-500 bg-brand-400/10 px-3 py-1.5 rounded-lg transition-colors"
            >
              Manage all →
            </Link>
          </div>

          {productsLoading ? (
            <div className="space-y-2">
              {[1, 2, 3].map(i => (
                <div key={i} className="animate-pulse h-16 bg-white/50 dark:bg-dark-800/50 rounded-2xl flex items-center px-4 gap-3">
                  <div className="w-12 h-12 bg-cream-200 dark:bg-white/5 rounded-xl" />
                  <div className="flex-1 space-y-2">
                    <div className="h-3 bg-cream-200 dark:bg-white/5 rounded-full w-1/3" />
                    <div className="h-2 bg-cream-200 dark:bg-white/5 rounded-full w-1/4" />
                  </div>
                </div>
              ))}
            </div>
          ) : !products || products.length === 0 ? (
            <div className="card p-8 text-center bg-gray-50/50 dark:bg-dark-800/20 border-dashed border-2 border-gray-200 dark:border-white/5">
              <Package size={36} className="text-brand-400/50 mx-auto mb-3" />
              <p className="text-dark-800/50 dark:text-white/40 text-sm font-medium mb-4">
                Your product catalog is empty.
              </p>
              <Link to="/admin/products/new" className="btn-primary text-sm py-2 px-6">
                Add a product
              </Link>
            </div>
          ) : (
            <div className="space-y-2">
              {products.slice(0, 6).map(product => (
                <div
                  key={product.id}
                  className="card p-4 flex items-center gap-3 hover:shadow-sm transition-shadow"
                >
                  <img
                    src={product.images?.[0] || 'https://placehold.co/48x48/f3f4f6/9ca3af?text=?'}
                    alt={product.title}
                    className="w-12 h-12 rounded-xl object-cover flex-shrink-0 bg-cream-100"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-dark-800 dark:text-white text-sm truncate">
                      {product.title}
                    </p>
                    <p className="text-xs text-dark-800/50 dark:text-white/40 mt-0.5">
                      {formatPrice(product.selling_price)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 flex-shrink-0">
                    <span
                      className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                        product.is_published
                          ? 'bg-green-100 text-green-600 dark:bg-green-950/30 dark:text-green-400'
                          : 'bg-cream-100 dark:bg-white/10 text-dark-800/50 dark:text-white/40'
                      }`}
                    >
                      {product.is_published ? 'Published' : 'Draft'}
                    </span>
                    {product.approval_status === 'pending' && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-600 dark:bg-amber-950/30 dark:text-amber-400">
                        Pending
                      </span>
                    )}
                  </div>
                </div>
              ))}
              {(products?.length ?? 0) > 6 && (
                <p className="text-xs text-center text-dark-800/40 dark:text-white/30 py-2">
                  +{(products?.length ?? 0) - 6} more products
                </p>
              )}
            </div>
          )}
        </motion.section>

        {/* Recent orders */}
        <motion.section variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-dark-800/50 dark:text-white/40 flex items-center gap-2">
              <ShoppingBag size={16} weight="duotone" /> Recent Orders
            </h2>
            {orders && orders.length > 0 && (
              <Link to="/admin/orders" className="text-xs font-semibold text-brand-400 hover:text-brand-500 bg-brand-400/10 px-3 py-1.5 rounded-lg transition-colors">
                View all →
              </Link>
            )}
          </div>
          
          {!orders || orders.length === 0 ? (
            <div className="card p-8 text-center bg-gray-50/50 dark:bg-dark-800/20 border-dashed border-2 border-gray-200 dark:border-white/5">
              <ShoppingBag size={36} className="text-brand-400/50 mx-auto mb-3" />
              <p className="text-dark-800/50 dark:text-white/40 text-sm font-medium">
                No orders yet. Share your store link to get your first sale!
              </p>
            </div>
          ) : (
            <div className="space-y-2">
              {orders.map((order: any) => (
                <div key={order.id} className="card p-4 flex items-center gap-3 hover:border-brand-400/30 transition-colors border border-transparent">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-brand-400/20 to-brand-400/5 flex items-center justify-center flex-shrink-0">
                    <ShoppingBag size={18} weight="duotone" className="text-brand-400" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-mono text-dark-800/50 dark:text-white/40 truncate">
                      #{order.id.slice(0, 8)}
                    </p>
                    <p className="font-semibold text-dark-800 dark:text-white text-sm">
                      {formatPrice(order.total)}
                    </p>
                  </div>
                  <span
                    className={`text-[10px] font-bold px-2 py-1 rounded-full flex-shrink-0 border ${
                      order.status === 'delivered'
                        ? 'bg-green-100/50 border-green-200 text-green-600 dark:bg-green-950/30 dark:border-green-800/50 dark:text-green-400'
                        : order.status === 'cancelled'
                        ? 'bg-red-100/50 border-red-200 text-red-500 dark:bg-red-950/20 dark:border-red-800/50 dark:text-red-400'
                        : 'bg-amber-100/50 border-amber-200 text-amber-600 dark:bg-amber-950/30 dark:border-amber-800/50 dark:text-amber-400'
                    }`}
                  >
                    {order.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </motion.section>

        {/* Followers section */}
        <motion.section variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}>
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-dark-800/50 dark:text-white/40 flex items-center gap-2">
              <UserList size={16} weight="duotone" /> Followers
              {(followerCount ?? 0) > 0 && (
                <span className="ml-1 text-[10px] font-bold bg-purple-500/10 text-purple-500 dark:text-purple-400 px-2 py-0.5 rounded-full">
                  {followerCount}
                </span>
              )}
            </h2>
          </div>

          {(followerCount ?? 0) === 0 ? (
            <div className="card p-8 text-center bg-gray-50/50 dark:bg-dark-800/20 border-dashed border-2 border-gray-200 dark:border-white/5">
              <UsersThree size={36} className="text-brand-400/50 mx-auto mb-3" />
              <p className="text-dark-800/50 dark:text-white/40 text-sm font-medium">
                No followers yet. Share your store link to grow your audience!
              </p>
            </div>
          ) : (
            <div className="card p-4 space-y-3">
              <p className="text-xs text-dark-800/50 dark:text-white/40">
                <span className="font-bold text-dark-800 dark:text-white">{followerCount}</span> {(followerCount ?? 0) === 1 ? 'person follows' : 'people follow'} your store.
              </p>
              <div className="flex flex-wrap gap-3">
                {(followerProfiles || []).map(fp => {
                  const initials = (fp.display_name || fp.email || '?')
                    .split(/\s+/).map((p: string) => p.charAt(0).toUpperCase()).slice(0, 2).join('')
                  return (
                    <div key={fp.id} className="flex items-center gap-2 bg-cream-50 dark:bg-white/5 rounded-xl px-3 py-2 border border-cream-200 dark:border-white/5">
                      {fp.avatar_url ? (
                        <img src={fp.avatar_url} alt="" className="w-7 h-7 rounded-full object-cover flex-shrink-0" />
                      ) : (
                        <div className="w-7 h-7 rounded-full bg-gradient-to-br from-brand-400 to-brand-500 text-white text-[10px] font-bold flex items-center justify-center flex-shrink-0">
                          {initials}
                        </div>
                      )}
                      <span className="text-xs font-semibold text-dark-800 dark:text-white truncate max-w-[100px]">
                        {fp.display_name || fp.email?.split('@')[0] || 'Customer'}
                      </span>
                    </div>
                  )
                })}
                {(followerCount ?? 0) > 10 && (
                  <div className="flex items-center gap-2 bg-cream-50 dark:bg-white/5 rounded-xl px-3 py-2 border border-cream-200 dark:border-white/5">
                    <span className="text-xs font-semibold text-dark-800/50 dark:text-white/40">+{(followerCount ?? 0) - 10} more</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </motion.section>

        {/* Quick actions */}
        <motion.section variants={{ hidden: { opacity: 0, y: 20 }, show: { opacity: 1, y: 0 } }}>
          <h2 className="text-sm font-bold uppercase tracking-wider text-dark-800/50 dark:text-white/40 mb-4 flex items-center gap-2">
            <Gear size={16} weight="duotone" /> Quick Actions
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {[
              { label: 'Add Product', Icon: Package, to: '/admin/products/new', color: 'text-brand-400' },
              { label: 'View Orders', Icon: ShoppingBag, to: '/admin/orders', color: 'text-blue-500' },
              { label: 'Reviews', Icon: Star, to: '/admin/reviews', color: 'text-amber-500' },
              { label: 'Settings', Icon: Gear, to: '/admin/settings', color: 'text-dark-400 dark:text-white/70' },
            ].map(({ label, Icon, to, color }) => (
              <Link
                key={label}
                to={to}
                className="card p-4 flex flex-col items-center gap-2 text-center hover:shadow-lg hover:-translate-y-1 transition-all group border border-cream-200/50 dark:border-white/5 bg-white/50 dark:bg-dark-800/50 backdrop-blur-md"
              >
                <div className={`p-3 rounded-full bg-cream-100 dark:bg-white/5 group-hover:scale-110 transition-transform ${color}`}>
                  <Icon size={24} weight="duotone" />
                </div>
                <span className="text-xs font-bold text-dark-800 dark:text-white">{label}</span>
              </Link>
            ))}
          </div>
        </motion.section>
      </motion.div>
    </div>
  )
}
