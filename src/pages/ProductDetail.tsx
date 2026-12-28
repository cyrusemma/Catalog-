import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { sizedImage, sizedSrcSetW } from '../lib/imageSize'
import { ArrowLeft, ShoppingCart, Star, CheckCircle, XCircle, SmileySad, ShareNetwork, Truck, Lightning, Clock, Heart, Check, Storefront, WhatsappLogo } from '@phosphor-icons/react'
import { motion, AnimatePresence } from 'framer-motion'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useProduct } from '../hooks/useProducts'
import { useCartStore } from '../store/cartStore'
import { useWishlistStore } from '../store/wishlistStore'
import { useRecentStore } from '../store/recentStore'
import { useCurrencyFormatter } from '../hooks/useCurrencyFormatter'
import { effectivePrice, activeFlashSalePrice, buildWhatsAppUrl, buildProductWhatsAppMessage } from '../lib/utils'
import { supabase } from '../lib/supabase'
import CountdownTimer from '../components/ui/CountdownTimer'
import ProductCard from '../components/ui/ProductCard'
import Image from '../components/ui/Image'
import { useSignInStore } from '../store/signInStore'
import { useCustomerSession } from '../hooks/useCustomerSession'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useStoreSettings } from '../hooks/useStoreSettings'
import SEOHead from '../components/layout/SEOHead'
import Breadcrumbs from '../components/ui/Breadcrumbs'
import { trackProductView, trackCartInteraction } from '../components/ui/AppReviewPrompt'
import { useStoreContext } from '../contexts/StoreContext'
import { toast } from 'sonner'
import type { ProductVariant } from '../types'
import { sanitizeHtml } from '../lib/sanitizeHtml'

export default function ProductDetail() {
  const settings = useStoreSettings()
  const formatPrice = useCurrencyFormatter()
  const { id, storeSlug } = useParams<{ id: string; storeSlug?: string }>()
  const isMarketplaceView = !storeSlug
  const { storeId } = useStoreContext()
  const { data: product, isLoading } = useProduct(id!, isMarketplaceView)
  useDocumentTitle(product?.title || 'Product')


  useEffect(() => {
    if (product) {
      trackProductView()
    }
  }, [product?.id])


  // Fetch related products in the same category
  const { data: relatedProducts } = useQuery({
    queryKey: ['related-products', product?.category_id, product?.id, isMarketplaceView, product?.store_id],
    queryFn: async () => {
      if (!product) return []
      let query = supabase
        .from('products')
        .select('*')
        .neq('id', product.id)
        .eq('is_published', true)

      if (isMarketplaceView) {
        // Main marketplace: same category, owned by platform OR approved merchant items
        query = query
          .eq('category_id', product.category_id)
          .or('store_id.is.null,is_approved_for_marketplace.eq.true')
      } else {
        // Merchant shop: same category, restricted to this merchant's store_id
        query = query
          .eq('store_id', product.store_id)
          .eq('category_id', product.category_id)
      }

      const { data } = await query.limit(4)
      return data || []
    },
    enabled: !!product?.category_id,
  })
  const addItem = useCartStore(s => s.addItem)
  const toggleWishlist = useWishlistStore(s => s.toggle)
  const isWishlisted = useWishlistStore(s => s.has(product?.id ?? ''))
  const addRecent = useRecentStore(s => s.addRecent)
  const recentItems = useRecentStore(s => s.recent)
  const [activeImg, setActiveImg] = useState(0)
  const [added, setAdded] = useState(false)
  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null)
  const [selectedSize, setSelectedSize] = useState<string | null>(null)
  const [selectedColor, setSelectedColor] = useState<string | null>(null)
  const [waitlistContact, setWaitlistContact] = useState('')
  const [waitlistLoading, setWaitlistLoading] = useState(false)
  const [waitlistSuccess, setWaitlistSuccess] = useState(false)

  const handleJoinWaitlist = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!waitlistContact.trim()) return
    setWaitlistLoading(true)
    try {
      await supabase.from('subscribers').insert({
        email: waitlistContact.includes('@') ? waitlistContact.trim() : null,
        phone: !waitlistContact.includes('@') ? waitlistContact.trim() : null,
        store_id: product?.store_id || null,
        source: `waitlist:${product?.id}`,
      })
    } catch (err) {
      console.warn('Waitlist submission notice:', err)
    } finally {
      setWaitlistLoading(false)
      setWaitlistSuccess(true)
      toast.success("You're on the waitlist! We'll notify you as soon as this item is restocked.")
    }
  }

  useEffect(() => {
    if (product) {
      addRecent(product)
      setActiveImg(0)
      // Reset or initialize selections when product changes
      if (product.variants && product.variants.length > 0) {
        setSelectedVariant(product.variants[0])
      } else {
        setSelectedVariant(null)
      }
      setSelectedSize(null)
      setSelectedColor(null)
    }
  }, [product, addRecent])

  const { session, profile, isLoggedIn } = useCustomerSession()
  const openSignInModal = useSignInStore(s => s.openModal)
  const qc = useQueryClient()
  const [followingWorking, setFollowingWorking] = useState(false)
  const isFollowing = !!product?.store_id && !!profile?.followed_stores?.includes(product.store_id)

  const handleFollowToggle = async () => {
    if (!isLoggedIn) {
      openSignInModal('Sign in to follow stores.')
      return
    }
    if (!profile || !product?.store_id) return
    setFollowingWorking(true)

    try {
      const currentFollows = profile.followed_stores || []
      let newFollows: string[]
      if (currentFollows.includes(product.store_id)) {
        newFollows = currentFollows.filter(id => id !== product.store_id)
      } else {
        newFollows = [...currentFollows, product.store_id]
      }

      const { error } = await supabase
        .from('profiles')
        .update({ followed_stores: newFollows })
        .eq('id', profile.id)

      if (error) {
        localStorage.setItem(`catalog_follows_${profile.id}`, JSON.stringify(newFollows))
        profile.followed_stores = newFollows
        qc.invalidateQueries({ queryKey: ['customer-profile'] })
        toast.success(currentFollows.includes(product.store_id) ? 'Unfollowed store' : 'Followed store!')
      } else {
        qc.invalidateQueries({ queryKey: ['customer-profile'] })
        toast.success(currentFollows.includes(product.store_id) ? 'Unfollowed store' : 'Followed store!')
      }
    } catch (err) {
      console.error(err)
      toast.error('Failed to update follow status')
    } finally {
      setFollowingWorking(false)
    }
  }

  const handleWishlist = () => {
    if (!product) return
    if (!session) {
      openSignInModal('Sign in to save favorites.')
      return
    }
    toggleWishlist(product)
  }

  const handleAddToCart = () => {
    if (!product) return
    addItem(product, 1, {
      variant: selectedVariant,
      size: selectedSize,
      color: selectedColor,
    })
    setAdded(true)
    trackCartInteraction()
    setTimeout(() => setAdded(false), 2000)
    
    if (!session) {
      openSignInModal('Create an account for a faster checkout experience!')
    }
  }

  const handleWhatsAppOrder = () => {
    if (!product) return
    const targetWhatsApp = (product.store as any)?.whatsapp_number || settings.whatsapp_number || '0599399983'
    const variantTitle = selectedVariant ? ` (${selectedVariant.name})` : ''
    const sizeColor = [selectedSize ? `Size: ${selectedSize}` : '', selectedColor ? `Color: ${selectedColor}` : ''].filter(Boolean).join(', ')
    const fullTitle = `${product.title}${variantTitle}${sizeColor ? ` [${sizeColor}]` : ''}`
    const msg = buildProductWhatsAppMessage(
      fullTitle,
      displayPrice,
      window.location.href,
      settings.currency || 'GHS'
    )
    window.open(buildWhatsAppUrl(targetWhatsApp, msg), '_blank')
  }

  const handleShare = async () => {
    if (!product) return
    const text = `Check this out: ${product.title} — GH₵ ${effectivePrice(product)}`
    const url = window.location.href
    if (navigator.share) {
      try { await navigator.share({ title: product.title, text, url }) } catch { /* user cancelled */ }
      return
    }
    window.open(`https://wa.me/?text=${encodeURIComponent(`${text}\n${url}`)}`, '_blank')
  }

  if (isLoading) {
    return (
      <main className="w-full flex-1 max-w-7xl mx-auto px-4 py-10 animate-pulse">
        <div className="h-6 w-28 bg-cream-100 dark:bg-dark-700 rounded mb-8" />
        <div className="grid md:grid-cols-2 gap-10">
          <div className="aspect-square bg-cream-100 dark:bg-dark-700 rounded-3xl" />
          <div className="space-y-4">
            <div className="h-8 bg-cream-100 dark:bg-dark-700 rounded w-3/4" />
            <div className="h-6 bg-cream-100 dark:bg-dark-700 rounded w-1/4" />
            <div className="h-24 bg-cream-100 dark:bg-dark-700 rounded" />
          </div>
        </div>
      </main>
    )
  }

  const backPath = storeSlug ? `/s/${storeSlug}` : '/shop'
  const backLabel = storeSlug ? 'Back to Storefront' : 'Back to Shop'
  const isUnauthorized = !isMarketplaceView && storeId && product && product.store_id !== storeId

  if (!product || isUnauthorized) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <div className="text-center">
          <SmileySad size={56} weight="duotone" className="text-brand-400 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-dark-800 dark:text-white mb-2">Product not found</h2>
          <Link to={backPath} className="btn-primary inline-flex mt-4">{backLabel}</Link>
        </div>
      </main>
    )
  }

  const variantImages = (product.variants || []).map(v => v.image_url).filter(Boolean) as string[]
  const rawImages = product.images?.length > 0 ? product.images : ['https://placehold.co/600x600/1a1008/d4820a?text=No+Image']
  const images = Array.from(new Set([...rawImages, ...variantImages]))

  const flashPrice = activeFlashSalePrice(product)
  const onFlashSale = flashPrice != null
  const displayPrice = selectedVariant ? selectedVariant.price : (flashPrice ?? product.selling_price)
  const strikePrice = selectedVariant
    ? (selectedVariant.original_price && selectedVariant.original_price > selectedVariant.price ? selectedVariant.original_price : null)
    : (onFlashSale
        ? product.selling_price
        : (product.original_price && product.original_price > product.selling_price ? product.original_price : null))

  const productSchema = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.title,
    image: images,
    description: product.description ? product.description.replace(/<[^>]*>/g, '').slice(0, 300) : product.title,
    sku: product.id,
    offers: {
      '@type': 'Offer',
      price: displayPrice,
      priceCurrency: settings.currency || 'GHS',
      availability:
        product.stock_status === 'out_of_stock'
          ? 'https://schema.org/OutOfStock'
          : 'https://schema.org/InStock',
      url: typeof window !== 'undefined' ? window.location.href : '',
    },
    ...(product.rating ? {
      aggregateRating: {
        '@type': 'AggregateRating',
        ratingValue: product.rating,
        reviewCount: product.rating_count || 1,
      }
    } : {}),
  }

  const breadcrumbItems = [
    { label: 'Shop', href: '/shop' },
    ...(product.category ? [{ label: product.category, href: `/shop?category=${encodeURIComponent(product.category)}` }] : []),
    { label: product.title },
  ]

  return (
    <main className="w-full flex-1 max-w-7xl mx-auto px-4 py-8 pb-28 lg:pb-10 space-y-6">
      <SEOHead
        title={product.title}
        description={product.description ? product.description.replace(/<[^>]*>/g, '').slice(0, 160) : `${product.title} - buy online on ${settings.store_name}`}
        image={images[0]}
        type="product"
        schemaData={productSchema}
      />

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <Breadcrumbs items={breadcrumbItems} />
        <Link to={backPath} className="inline-flex items-center gap-1.5 text-xs text-dark-800/60 dark:text-white/50 hover:text-brand-400 transition-colors">
          <ArrowLeft size={14} /> {backLabel}
        </Link>
      </div>


      <div className="grid md:grid-cols-2 gap-8 lg:gap-14 min-w-0">
        {/* Images */}
        <div className="min-w-0">
          <div className="aspect-square rounded-3xl overflow-hidden bg-cream-100 dark:bg-dark-800 border border-cream-200 dark:border-brand-400/15 mb-3 relative">
            <AnimatePresence mode="wait">
              <motion.img
                key={activeImg}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.25 }}
                src={sizedImage(images[activeImg], 960)}
                srcSet={sizedSrcSetW(images[activeImg], [640, 960, 1280])}
                sizes="(min-width: 768px) 50vw, 100vw"
                alt={product.title}
                className="w-full h-full object-cover"
              />
            </AnimatePresence>
            {/* Wishlist overlay button on image */}
            <motion.button
              type="button"
              onClick={handleWishlist}
              whileTap={{ scale: 0.82 }}
              animate={isWishlisted ? { scale: [1, 1.25, 1] } : { scale: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 18 }}
              aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              className="absolute top-3 right-3 w-10 h-10 bg-white/90 dark:bg-dark-900/80 backdrop-blur-md rounded-full flex items-center justify-center shadow-md ring-1 ring-black/5 z-10"
            >
              <Heart
                size={20}
                weight={isWishlisted ? 'fill' : 'regular'}
                className={isWishlisted ? 'text-red-500' : 'text-dark-800/60 dark:text-white/60'}
              />
            </motion.button>
          </div>
          {images.length > 1 && (
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
              {images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImg(i)}
                  aria-label={`Show image ${i + 1}`}
                  className={`flex-shrink-0 w-16 h-16 rounded-xl overflow-hidden border-2 transition-all ${
                    activeImg === i ? 'border-brand-400 shadow-amber-glow' : 'border-transparent opacity-60 hover:opacity-100'
                  }`}
                >
                  <Image src={img} sizes="96px" alt="" className="w-full h-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Details */}
        <div className="flex flex-col min-w-0">
          <div className="flex items-start justify-between gap-3 mb-2">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-dark-800/60 dark:text-white/55 text-sm font-medium">{product.category}</span>
              {product.is_preorder && (
                <span className="bg-blue-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                  <Clock size={11} weight="fill" /> PREORDER
                </span>
              )}
            </div>
          </div>
          <div className="flex items-start justify-between gap-3 mb-4">
            <h1 className="min-w-0 text-3xl sm:text-4xl font-display font-bold text-dark-800 dark:text-white leading-snug flex-1 break-words">{product.title}</h1>
            {/* Wishlist button beside title on desktop */}
            <motion.button
              type="button"
              onClick={handleWishlist}
              whileTap={{ scale: 0.82 }}
              animate={isWishlisted ? { scale: [1, 1.3, 1] } : { scale: 1 }}
              transition={{ type: 'spring', stiffness: 400, damping: 18 }}
              aria-label={isWishlisted ? 'Remove from wishlist' : 'Save to wishlist'}
              className={`flex-shrink-0 w-11 h-11 rounded-2xl border flex items-center justify-center transition-colors ${
                isWishlisted
                  ? 'bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800/30 text-red-500'
                  : 'bg-cream-100 dark:bg-dark-700 border-cream-200 dark:border-white/10 text-dark-800/50 dark:text-white/40 hover:text-red-500 hover:border-red-200 dark:hover:border-red-800/30'
              }`}
            >
              <Heart size={20} weight={isWishlisted ? 'fill' : 'regular'} />
            </motion.button>
          </div>

          {product.rating && (
            <div className="flex items-center gap-2 mb-4">
              <a 
                href="#reviews"
                onClick={(e) => {
                  e.preventDefault();
                  document.getElementById('reviews')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className="flex items-center gap-2 hover:opacity-80 transition-opacity cursor-pointer group"
              >
                <div className="flex">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star
                      key={i}
                      size={14}
                      weight={i < Math.round(product.rating!) ? 'fill' : 'regular'}
                      className={i < Math.round(product.rating!) ? 'text-brand-400 fill-brand-400 drop-shadow-[0_0_6px_rgba(212,130,10,0.6)] group-hover:drop-shadow-[0_0_8px_rgba(212,130,10,0.8)] transition-all' : 'text-cream-300 dark:text-white/20'}
                    />
                  ))}
                </div>
                <span className="text-brand-400 text-sm font-medium hover:underline decoration-brand-400/30 underline-offset-4">{product.rating} ({product.rating_count} reviews)</span>
              </a>
            </div>
          )}

          {/* Price card */}
          <div className={`rounded-2xl p-4 sm:p-5 mb-5 ${
            onFlashSale
              ? 'bg-rose-50 dark:bg-rose-950/20 border border-rose-200 dark:border-rose-900/40'
              : 'bg-white dark:bg-dark-800 border border-cream-200 dark:border-white/10 shadow-sm'
          }`}>
            {onFlashSale && product.flash_sale_ends_at && (
              <div className="flex items-center justify-between gap-3 mb-3 pb-3 border-b border-rose-200 dark:border-rose-900/40">
                <span className="inline-flex items-center gap-1.5 text-rose-600 dark:text-rose-400 font-bold text-xs uppercase tracking-wide">
                  <Lightning size={14} weight="fill" /> Flash Sale
                </span>
                <CountdownTimer endsAt={product.flash_sale_ends_at} variant="bar" />
              </div>
            )}
            <div className="flex items-baseline gap-3 flex-wrap">
              <p className={`text-2xl sm:text-3xl font-extrabold tracking-tight ${onFlashSale ? 'text-rose-600 dark:text-rose-400' : 'text-dark-800 dark:text-white'}`}>
                {formatPrice(displayPrice)}
              </p>
              {strikePrice && (
                <div className="flex items-center gap-2">
                  <del className="discount-strike text-dark-800/40 dark:text-white/30 text-sm font-medium">
                    {formatPrice(strikePrice)}
                  </del>
                  <span className="text-[11px] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 px-2 py-0.5 rounded-full border border-rose-200 dark:border-rose-900/30">
                    -{Math.round(((strikePrice - displayPrice) / strikePrice) * 100)}%
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Stock & Delivery info row */}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 mb-6 p-3 rounded-2xl bg-cream-50/70 dark:bg-dark-800/50 border border-cream-200/60 dark:border-white/5 text-xs">
            {(() => {
              const currentStock = selectedVariant && typeof selectedVariant.stock === 'number'
                ? selectedVariant.stock
                : product.stock
              const currentStatus = selectedVariant && typeof selectedVariant.stock === 'number'
                ? (selectedVariant.stock <= 0 ? 'out_of_stock' : selectedVariant.stock <= 3 ? 'few_units_left' : 'in_stock')
                : product.stock_status

              return (
                <div className="flex items-center gap-1.5">
                  {currentStatus === 'in_stock' && (
                    <>
                      <CheckCircle size={15} weight="fill" className="text-emerald-500" />
                      <span className="text-emerald-600 dark:text-emerald-400 font-semibold">In Stock</span>
                    </>
                  )}
                  {currentStatus === 'few_units_left' && (
                    <>
                      <CheckCircle size={15} weight="fill" className="text-amber-500" />
                      <span className="text-amber-600 dark:text-amber-400 font-semibold">
                        Few units left{currentStock > 0 ? ` (${currentStock} remaining)` : ''}
                      </span>
                    </>
                  )}
                  {currentStatus === 'out_of_stock' && (
                    <>
                      <XCircle size={15} weight="fill" className="text-rose-500" />
                      <span className="text-rose-600 dark:text-rose-400 font-semibold">Out of Stock</span>
                    </>
                  )}
                </div>
              )
            })()}

            <span className="text-dark-800/20 dark:text-white/20 hidden sm:inline">•</span>

            <div className="flex items-center gap-1.5 text-dark-800/70 dark:text-white/60">
              <Truck size={15} weight="duotone" className={Number(product.delivery_fee) > 0 ? 'text-brand-400' : 'text-emerald-500'} />
              {Number(product.delivery_fee) > 0 ? (
                <span>
                  Delivery: <span className="font-semibold text-dark-800 dark:text-white">{formatPrice(Number(product.delivery_fee))}</span>
                </span>
              ) : (
                <span className="text-emerald-600 dark:text-emerald-400 font-semibold">Free delivery</span>
              )}
            </div>
          </div>

          {/* Available Options / Variations (e.g. 500GB, 1TB) */}
          {product.variants && product.variants.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2.5">
                <p className="text-dark-800 dark:text-white text-sm font-semibold">
                  Select Option / Variation
                </p>
                {selectedVariant && (
                  <span className="text-xs font-bold text-brand-400">
                    {selectedVariant.name}
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {product.variants.map((v) => {
                  const isSelected = selectedVariant?.id === v.id || (!selectedVariant && product.variants![0]?.id === v.id)
                  const isSoldOut = typeof v.stock === 'number' && v.stock <= 0
                  return (
                    <motion.button
                      key={v.id}
                      type="button"
                      onClick={() => {
                        setSelectedVariant(v)
                        if (v.image_url) {
                          const idx = images.indexOf(v.image_url)
                          if (idx >= 0) setActiveImg(idx)
                        }
                        if (v.size) setSelectedSize(v.size)
                        if (v.color) setSelectedColor(v.color)
                      }}
                      whileTap={{ scale: 0.95 }}
                      className={`p-3 rounded-2xl border-2 text-left transition-all relative overflow-hidden flex flex-col justify-between ${
                        isSoldOut
                          ? 'border-gray-200 dark:border-white/5 opacity-60 bg-gray-50/50 dark:bg-dark-800/30'
                          : isSelected
                          ? 'border-brand-400 bg-brand-400/10 shadow-amber-glow'
                          : 'border-cream-200 dark:border-white/10 glass hover:border-brand-400/40 hover:bg-brand-400/5'
                      }`}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {v.image_url && (
                          <img
                            src={v.image_url}
                            alt={v.name}
                            className="w-10 h-10 rounded-xl object-cover flex-shrink-0 border border-black/10 shadow-sm"
                          />
                        )}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className={`text-xs font-bold truncate ${isSelected ? 'text-brand-500 dark:text-brand-400' : 'text-dark-800 dark:text-white'}`}>
                              {v.name}
                            </p>
                            {isSoldOut && (
                              <span className="text-[9px] font-extrabold text-red-500 bg-red-50 dark:bg-red-950/40 px-1.5 py-0.2 rounded">
                                Sold out
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-extrabold text-dark-800/90 dark:text-white/90 mt-0.5">
                            {formatPrice(v.price)}
                          </p>
                        </div>
                      </div>
                      {isSelected && (
                        <div className="absolute top-2 right-2 w-4 h-4 rounded-full bg-brand-400 text-white flex items-center justify-center shadow-sm">
                          <Check size={10} weight="bold" />
                        </div>
                      )}
                    </motion.button>
                  )
                })}
              </div>
            </div>
          )}

          {/* Available sizes */}
          {product.sizes && product.sizes.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-dark-800 dark:text-white text-sm font-semibold">
                  Size
                </p>
                {selectedSize && (
                  <span className="text-xs font-semibold text-brand-400">{selectedSize}</span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {product.sizes.map(s => {
                  const active = selectedSize === s
                  return (
                    <motion.button
                      key={s}
                      type="button"
                      onClick={() => setSelectedSize(active ? null : s)}
                      whileTap={{ scale: 0.92 }}
                      animate={active ? { scale: 1.06 } : { scale: 1 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                      aria-label={`Select size ${s}`}
                      aria-pressed={active}
                      className={`relative inline-flex items-center justify-center min-w-[2.75rem] px-3 py-1.5 rounded-lg border-2 text-sm font-semibold transition-colors duration-150 ${
                        active
                          ? 'border-brand-400 bg-brand-400 text-white shadow-amber-glow'
                          : 'border-brand-400/30 bg-brand-400/5 text-dark-800 dark:text-white hover:border-brand-400/60 hover:bg-brand-400/10'
                      }`}
                    >
                      {s}
                    </motion.button>
                  )
                })}
              </div>
              {!selectedSize && (
                <p className="text-dark-800/45 dark:text-white/35 text-[11px] mt-2">
                  Tap to select your size.
                </p>
              )}
            </div>
          )}

          {/* Available colors */}
          {product.colors && product.colors.length > 0 && (
            <div className="mb-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-dark-800 dark:text-white text-sm font-semibold">
                  Color
                </p>
                {selectedColor && (
                  <span className="text-xs font-semibold text-brand-400">{selectedColor}</span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {product.colors.map(c => {
                  const active = selectedColor === c
                  return (
                    <motion.button
                      key={c}
                      type="button"
                      onClick={() => setSelectedColor(active ? null : c)}
                      whileTap={{ scale: 0.92 }}
                      animate={active ? { scale: 1.06 } : { scale: 1 }}
                      transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                      aria-label={`Select color ${c}`}
                      aria-pressed={active}
                      className={`relative inline-flex items-center justify-center min-w-[2.75rem] px-3 py-1.5 rounded-lg border-2 text-sm font-semibold transition-colors duration-150 ${
                        active
                          ? 'border-brand-400 bg-brand-400 text-white shadow-amber-glow'
                          : 'border-brand-400/30 bg-brand-400/5 text-dark-800 dark:text-white hover:border-brand-400/60 hover:bg-brand-400/10'
                      }`}
                    >
                      {c}
                    </motion.button>
                  )
                })}
              </div>
              {!selectedColor && (
                <p className="text-dark-800/45 dark:text-white/35 text-[11px] mt-2">
                  Tap to select your color.
                </p>
              )}
            </div>
          )}

          {product.description && (
            <div 
              className="text-dark-800/70 dark:text-white/60 text-sm leading-relaxed mb-6 [&>p]:mb-3 [&>ul]:list-disc [&>ul]:pl-5 [&>ul]:mb-3 [&>ol]:list-decimal [&>ol]:pl-5 [&>ol]:mb-3 [&_a]:text-brand-400 hover:[&_a]:text-brand-500 [&_a]:underline"
              dangerouslySetInnerHTML={{ __html: sanitizeHtml(product.description) }}
            />
          )}

          {product.key_features && product.key_features.length > 0 && (
            <div className="mb-6">
              <h3 className="text-dark-800 dark:text-white font-semibold mb-3">Key Features</h3>
              <ul className="space-y-2">
                {product.key_features.map((f, i) => (
                  <li key={i} className="flex items-start gap-2 text-sm text-dark-800/70 dark:text-white/60">
                    <span className="w-1.5 h-1.5 rounded-full bg-brand-400 mt-1.5 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Actions */}
          {(() => {
            const isOptionSoldOut = (selectedVariant && typeof selectedVariant.stock === 'number')
              ? selectedVariant.stock <= 0
              : (product.stock_status === 'out_of_stock' || (typeof product.stock === 'number' && product.stock <= 0))
            if (isOptionSoldOut) {
              return (
                <div className="mt-auto pt-4 space-y-4">
                  <div className="w-full flex items-center justify-center gap-2 py-3.5 rounded-2xl font-bold bg-gray-100 dark:bg-dark-800 text-gray-400 dark:text-white/30 border border-gray-200 dark:border-white/10 cursor-not-allowed">
                    <XCircle size={20} weight="fill" className="text-red-500" />
                    <span>{selectedVariant && typeof selectedVariant.stock === 'number' && selectedVariant.stock <= 0 ? `Option "${selectedVariant.name}" is Out of Stock` : 'Out of Stock'}</span>
                  </div>

                  {/* Waitlist / Backorder Box */}
                  <div className="p-4 rounded-2xl bg-cream-50 dark:bg-dark-800/60 border border-cream-200 dark:border-white/10 space-y-2.5">
                    <div className="flex items-center gap-2">
                      <span className="text-base">🔔</span>
                      <div>
                        <h4 className="text-xs font-bold text-dark-800 dark:text-white">Notify me when restocked</h4>
                        <p className="text-[11px] text-dark-800/60 dark:text-white/50">Leave your phone or email to receive an instant restock alert.</p>
                      </div>
                    </div>
                    {waitlistSuccess ? (
                      <div className="flex items-center gap-2 text-xs font-semibold text-green-600 dark:text-green-400 bg-green-50 dark:bg-green-950/40 p-2.5 rounded-xl border border-green-200 dark:border-green-800">
                        <Check size={14} weight="bold" />
                        <span>You're on the waitlist! We'll alert you as soon as this item is back.</span>
                      </div>
                    ) : (
                      <form onSubmit={handleJoinWaitlist} className="flex gap-2">
                        <input
                          type="text"
                          value={waitlistContact}
                          onChange={e => setWaitlistContact(e.target.value)}
                          placeholder="Enter email or phone number"
                          required
                          className="flex-1 bg-white dark:bg-dark-900 border border-cream-200 dark:border-white/10 rounded-xl px-3 py-2 text-xs text-dark-800 dark:text-white placeholder-dark-800/40 dark:placeholder-white/40 outline-none focus:border-brand-400"
                        />
                        <button
                          type="submit"
                          disabled={waitlistLoading || !waitlistContact.trim()}
                          className="px-4 py-2 rounded-xl bg-brand-400 hover:bg-brand-500 text-white text-xs font-bold transition-colors disabled:opacity-50"
                        >
                          {waitlistLoading ? 'Saving...' : 'Notify Me'}
                        </button>
                      </form>
                    )}
                  </div>
                </div>
              )
            }
            return (
              <div className="space-y-3 mt-auto pt-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <motion.button
                    type="button"
                    onClick={() => {
                      handleAddToCart()
                      // Reset selections after adding to cart
                      setTimeout(() => {
                        setSelectedSize(null)
                        setSelectedColor(null)
                      }, 2000)
                    }}
                    whileTap={{ scale: 0.98 }}
                    className={`w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl font-bold transition-all text-sm shadow-md ${
                      added
                        ? 'bg-emerald-500 text-white shadow-[0_0_15px_rgba(16,185,129,0.4)]'
                        : 'bg-brand-400 hover:bg-brand-500 active:bg-brand-600 text-white shadow-amber-glow'
                    }`}
                  >
                    {added ? <Check size={18} weight="bold" /> : <ShoppingCart size={18} weight="duotone" />}
                    <span>
                      {added
                        ? 'Added to Cart!'
                        : (() => {
                            const details = [selectedVariant?.name, selectedSize, selectedColor].filter(Boolean)
                            if (details.length > 0) return `Add to Cart (${details.join(' · ')})`
                            return 'Add to Cart'
                          })()}
                    </span>
                  </motion.button>

                  <motion.button
                    type="button"
                    onClick={handleWhatsAppOrder}
                    whileTap={{ scale: 0.98 }}
                    className="w-full flex items-center justify-center gap-2 py-3.5 px-4 rounded-2xl font-semibold text-sm border border-dark-800/15 dark:border-white/15 bg-transparent text-dark-800 dark:text-white hover:bg-dark-800/[0.04] dark:hover:bg-white/[0.06] active:bg-dark-800/[0.08] transition-colors"
                  >
                    <WhatsappLogo size={19} weight="fill" className="text-emerald-600 dark:text-emerald-400" />
                    <span>Order via WhatsApp</span>
                  </motion.button>
                </div>
              </div>
            )
          })()}

          {/* Seller / Merchant Info Card */}
          {product.store_id && product.store && (
            <div className="card p-4 mt-6 border border-cream-200 dark:border-white/10 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 min-w-0">
                {product.store.logo_url ? (
                  <img
                    src={product.store.logo_url}
                    alt={product.store.name}
                    className="w-12 h-12 rounded-xl object-cover border border-cream-200 dark:border-white/10 flex-shrink-0"
                  />
                ) : (
                  <div className="w-12 h-12 rounded-xl bg-brand-400/10 flex items-center justify-center text-brand-400 flex-shrink-0">
                    <Storefront size={20} weight="duotone" />
                  </div>
                )}
                <div className="min-w-0">
                  <span className="text-xs text-dark-800/50 dark:text-white/45 font-medium block">Seller</span>
                  <Link
                    to={`/s/${product.store.slug}`}
                    className="text-sm font-bold text-dark-800 dark:text-white hover:text-brand-400 transition-colors truncate block"
                  >
                    {product.store.name}
                  </Link>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={handleFollowToggle}
                  disabled={followingWorking}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all ${
                    isFollowing
                      ? 'bg-cream-100 dark:bg-dark-700 text-dark-800/80 dark:text-white/80 border border-cream-200 dark:border-white/10'
                      : 'bg-brand-400 hover:bg-brand-500 text-white shadow-sm'
                  }`}
                >
                  {isFollowing ? (
                    <>
                      <Check size={12} weight="bold" />
                      Following
                    </>
                  ) : (
                    '+ Follow'
                  )}
                </button>
                <Link
                  to={`/s/${product.store.slug}`}
                  className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-cream-100 dark:bg-dark-700 hover:bg-cream-200 dark:hover:bg-dark-600 border border-cream-200 dark:border-white/10 text-dark-800/80 dark:text-white/80 transition-colors"
                >
                  Visit Shop
                </Link>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleShare}
            className="mt-3 self-start inline-flex items-center gap-2 px-2 py-2 -ml-2 rounded-xl text-sm font-medium text-dark-800/70 dark:text-white/70 hover:text-dark-800 dark:hover:text-white hover:bg-dark-800/[0.04] dark:hover:bg-white/[0.06] transition-colors"
          >
            <ShareNetwork size={16} weight="duotone" />
            Share
          </button>
        </div>
      </div>

      {relatedProducts && relatedProducts.length > 0 && (
        <div className="mt-16 sm:mt-24 pt-10 border-t border-cream-200 dark:border-dark-700/50">
          <h2 className="text-xl sm:text-2xl font-display font-bold text-dark-800 dark:text-white mb-6">
            More in this Category
          </h2>
          <div className="flex overflow-x-auto snap-x snap-mandatory hide-scrollbar gap-3 sm:gap-4 pb-4 -mx-4 px-4 sm:mx-0 sm:px-0">
            {relatedProducts.map((p, index) => (
              <div key={p.id} className="w-[160px] sm:w-[200px] flex-shrink-0 snap-start">
                <ProductCard product={p} index={index} compact={true} />
              </div>
            ))}
          </div>
        </div>
      )}

      {recentItems.filter(p => p.id !== product.id).length > 0 && (
        <div className="mt-16 sm:mt-24 pt-10 border-t border-cream-200 dark:border-dark-700/50">
          <h2 className="text-xl sm:text-2xl font-display font-bold text-dark-800 dark:text-white mb-6">
            Recently Viewed
          </h2>
          <div className="flex overflow-x-auto snap-x snap-mandatory hide-scrollbar gap-3 sm:gap-4 pb-4 -mx-4 px-4 sm:mx-0 sm:px-0">
            {recentItems
              .filter(p => p.id !== product.id)
              .slice(0, 8)
              .map((p, index) => (
                <div key={p.id} className="w-[160px] sm:w-[200px] flex-shrink-0 snap-start">
                  <ProductCard product={p} index={index} compact={true} />
                </div>
              ))}
          </div>
        </div>
      )}

      {/* ── Product Reviews ── */}
      <ProductReviewsSection productId={product.id} storeId={product.store_id ?? null} />
    </main>
  )
}

// ─── Reviews Section Component ───────────────────────────────────────────────

function StarDisplay({ rating, size = 14 }: { rating: number; size?: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star
          key={i}
          size={size}
          weight={i < Math.round(rating) ? 'fill' : 'regular'}
          className={
            i < Math.round(rating)
              ? 'text-brand-400 fill-brand-400 drop-shadow-[0_0_4px_rgba(212,130,10,0.5)]'
              : 'text-cream-300 dark:text-white/20'
          }
        />
      ))}
    </div>
  )
}

export function ProductReviewsSection({
  productId,
  storeId,
}: {
  productId: string
  storeId: string | null
}) {
  const { session } = useCustomerSession()
  const openSignInModal = useSignInStore(s => s.openModal)
  const [formOpen, setFormOpen] = useState(false)
  const [rating, setRating] = useState(5)
  const [hoverRating, setHoverRating] = useState(0)
  const [comment, setComment] = useState('')
  const [reviewerName, setReviewerName] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [submitted, setSubmitted] = useState(false)

  const { data: reviews, refetch } = useQuery({
    queryKey: ['product-reviews', productId],
    queryFn: async () => {
      const { data } = await supabase
        .from('product_reviews')
        .select('*')
        .eq('product_id', productId)
        .eq('status', 'published')
        .order('created_at', { ascending: false })
      return data || []
    },
  })

  const avgRating =
    reviews && reviews.length > 0
      ? reviews.reduce((sum: number, r: any) => sum + r.rating, 0) / reviews.length
      : null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!session) {
      openSignInModal('Sign in to leave a review.')
      return
    }
    setIsSubmitting(true)
    try {
      await supabase.from('product_reviews').insert({
        product_id: productId,
        store_id: storeId,
        customer_id: session.user.id,
        reviewer_name: reviewerName.trim() || null,
        rating,
        comment: comment.trim() || null,
        status: 'pending',
      })
      setSubmitted(true)
      setFormOpen(false)
      refetch()
    } catch (err) {
      console.error(err)
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <div id="reviews" className="mt-16 sm:mt-24 pt-10 border-t border-cream-200 dark:border-dark-700/50">
      {/* Section header */}
      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div>
          <h2 className="text-xl sm:text-2xl font-display font-bold text-dark-800 dark:text-white">
            Customer Reviews
          </h2>
          {avgRating && (
            <div className="flex items-center gap-2 mt-1">
              <StarDisplay rating={avgRating} size={16} />
              <span className="text-sm text-dark-800/60 dark:text-white/50">
                {avgRating.toFixed(1)} · {reviews?.length} review{reviews?.length !== 1 ? 's' : ''}
              </span>
            </div>
          )}
        </div>
        {!submitted && (
          <button
            type="button"
            onClick={() => {
              if (!session) { openSignInModal('Sign in to leave a review.'); return }
              setFormOpen(v => !v)
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-2xl border border-brand-400/30 text-brand-400 text-sm font-semibold hover:bg-brand-400/10 transition-colors"
          >
            <Star size={14} weight="duotone" />
            {formOpen ? 'Cancel' : 'Write a review'}
          </button>
        )}
      </div>

      {/* Submission confirmation */}
      {submitted && (
        <div className="flex items-center justify-center gap-3 bg-brand-50 dark:bg-brand-950/20 border border-brand-200 dark:border-brand-800/30 rounded-2xl px-6 py-6 mb-6 text-brand-600 dark:text-brand-400 font-medium text-center">
          <Heart size={24} weight="fill" className="animate-pulse" />
          Thank you for your review!
        </div>
      )}

      {/* Review form */}
      <AnimatePresence>
        {formOpen && (
          <motion.form
            key="review-form"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onSubmit={handleSubmit}
            className="card p-5 mb-8 space-y-4"
          >
            <div>
              <p className="text-sm font-semibold text-dark-800 dark:text-white mb-2">Your rating</p>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map(star => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="transition-transform hover:scale-110"
                    aria-label={`Rate ${star} stars`}
                  >
                    <Star
                      size={28}
                      weight={(hoverRating || rating) >= star ? 'fill' : 'regular'}
                      className={(hoverRating || rating) >= star ? 'text-brand-400' : 'text-cream-300 dark:text-white/20'}
                    />
                  </button>
                ))}
              </div>
            </div>
            <input
              type="text"
              placeholder="Your name (optional)"
              value={reviewerName}
              onChange={e => setReviewerName(e.target.value)}
              className="input w-full text-sm"
            />
            <textarea
              placeholder="Share your thoughts about this product..."
              value={comment}
              onChange={e => setComment(e.target.value)}
              rows={3}
              className="input w-full text-sm resize-none"
            />
            <button
              type="submit"
              disabled={isSubmitting}
              className="btn-primary w-full py-3 text-sm"
            >
              {isSubmitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </motion.form>
        )}
      </AnimatePresence>

      {/* Published reviews list */}
      {!reviews || reviews.length === 0 ? (
        <div className="text-center py-10 text-dark-800/40 dark:text-white/30 text-sm">
          No reviews yet. Be the first to review this product!
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review: any) => (
            <div key={review.id} className="card p-5">
              <div className="flex items-start justify-between gap-4 mb-2">
                <div>
                  <p className="font-semibold text-dark-800 dark:text-white text-sm">
                    {review.reviewer_name || 'Anonymous'}
                  </p>
                  <p className="text-[11px] text-dark-800/40 dark:text-white/30 mt-0.5">
                    {new Date(review.created_at).toLocaleDateString(undefined, {
                      year: 'numeric',
                      month: 'short',
                      day: 'numeric',
                    })}
                  </p>
                </div>
                <StarDisplay rating={review.rating} />
              </div>
              {review.comment && (
                <p className="text-sm text-dark-800/70 dark:text-white/60 leading-relaxed">
                  {review.comment}
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
