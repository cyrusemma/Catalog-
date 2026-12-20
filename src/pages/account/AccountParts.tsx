/**
 * Shared building blocks for the Account area: section map + URL slugs,
 * the workspace switcher (shopping / merchant store / platform admin) and the
 * section list used by the desktop rail, the slide menu and the mobile hub.
 */
import { Link } from 'react-router-dom'
import {
  ShoppingBag,
  Storefront,
  ShieldStar,
  CaretRight,
  ArrowUpRight,
  SignOut,
  Plus,
} from '@phosphor-icons/react'
import type { Icon } from '@phosphor-icons/react'
import { useManagedStore } from '../../store/managedStoreStore'

// ─── Sections & routing ──────────────────────────────────────────────────────

export type TabId =
  | 'overview'
  | 'orders'
  | 'wishlist'
  | 'recent'
  | 'vouchers'
  | 'inbox'
  | 'followed'
  | 'address'
  | 'alerts'
  | 'store'

/** URL segment for each section: /account/<slug>. Overview lives at /account. */
export const TAB_SLUGS: Record<TabId, string> = {
  overview: '',
  orders: 'orders',
  wishlist: 'saved',
  recent: 'recent',
  vouchers: 'coupons',
  inbox: 'inbox',
  followed: 'following',
  address: 'addresses',
  alerts: 'notifications',
  store: 'selling',
}

export const SLUG_TO_TAB: Record<string, TabId> = Object.fromEntries(
  (Object.entries(TAB_SLUGS) as [TabId, string][]).map(([id, slug]) => [slug, id]),
)

export const tabPath = (id: TabId) => (id === 'overview' ? '/account' : `/account/${TAB_SLUGS[id]}`)

export interface NavItem {
  id: TabId
  label: string
  hint: string
  icon: Icon
  count?: number
}

export interface NavSection {
  title: string
  items: NavItem[]
}

// ─── Workspace switcher ──────────────────────────────────────────────────────

interface WorkspaceProps {
  store: { name: string; slug: string; approval_status?: string | null } | null | undefined
  isAdmin: boolean
  onNavigate?: () => void
}

/**
 * Three different places a signed-in person can work from. They look and read
 * differently on purpose so a merchant never confuses their own store with the
 * marketplace admin:
 *   amber  – Shopping (this area)
 *   green  – Your store (/merchant)
 *   ink    – Platform admin (/admin)
 */
export function WorkspaceSwitcher({ store, isAdmin, onNavigate }: WorkspaceProps) {
  // Leave any client's shop an admin was running, so each link opens what it names.
  const open = () => { useManagedStore.getState().stop(); onNavigate?.() }
  const pending = store?.approval_status && store.approval_status !== 'approved'

  return (
    <div className="space-y-1.5">
      <p className="px-1 text-xs font-semibold text-dark-800/55 dark:text-white/50">Your workspaces</p>
      <div className="rounded-2xl border border-cream-200 dark:border-white/10 divide-y divide-cream-100 dark:divide-white/5 overflow-hidden bg-white dark:bg-dark-800">
        {/* Shopping — always the current context on this page */}
        <div className="flex items-center gap-3 px-3 py-2.5 bg-brand-400/[0.07]">
          <span className="w-9 h-9 rounded-xl bg-brand-400/15 text-brand-500 dark:text-brand-400 flex items-center justify-center flex-shrink-0">
            <ShoppingBag size={18} weight="fill" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-semibold text-dark-800 dark:text-white">Shopping</span>
            <span className="block text-xs text-dark-800/55 dark:text-white/50 truncate">Orders, saved items, coupons</span>
          </span>
          <span className="text-[11px] font-semibold text-brand-500 dark:text-brand-400">You’re here</span>
        </div>

        {/* Merchant store */}
        {store ? (
          <div className="flex items-center">
          <Link
            to="/merchant"
            onClick={open}
            className="flex-1 min-w-0 flex items-center gap-3 pl-3 pr-1 py-2.5 hover:bg-emerald-500/[0.06] transition-colors"
          >
            <span className="w-9 h-9 rounded-xl bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 flex items-center justify-center flex-shrink-0">
              <Storefront size={18} weight="fill" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-dark-800 dark:text-white truncate">{store.name}</span>
              <span className="block text-xs text-dark-800/55 dark:text-white/50 truncate">
                {pending ? 'Awaiting approval · manage your store' : 'Your store · products and orders'}
              </span>
            </span>
          </Link>
          <Link to={`/s/${store.slug}`} onClick={onNavigate} aria-label={`View ${store.name} as customers see it`}
            className="flex-shrink-0 h-9 mr-2 px-3 rounded-xl inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-500/10 hover:bg-emerald-500/20 transition-colors">
            View shop <ArrowUpRight size={13} weight="bold" />
          </Link>
          </div>
        ) : !isAdmin ? (
          <Link
            to={tabPath('store')}
            onClick={onNavigate}
            className="flex items-center gap-3 px-3 py-2.5 hover:bg-cream-50 dark:hover:bg-white/5 transition-colors"
          >
            <span className="w-9 h-9 rounded-xl border border-dashed border-dark-800/25 dark:border-white/25 text-dark-800/50 dark:text-white/50 flex items-center justify-center flex-shrink-0">
              <Plus size={16} weight="bold" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-dark-800 dark:text-white">Open your own store</span>
              <span className="block text-xs text-dark-800/55 dark:text-white/50 truncate">Sell your products on Catalog</span>
            </span>
            <CaretRight size={14} weight="bold" className="text-dark-800/30 dark:text-white/30 flex-shrink-0" />
          </Link>
        ) : null}

        {/* Platform admin */}
        {isAdmin && (
          <Link
            to="/admin"
            onClick={open}
            className="flex items-center gap-3 px-3 py-2.5 hover:bg-dark-800/[0.05] dark:hover:bg-white/5 transition-colors group"
          >
            <span className="w-9 h-9 rounded-xl bg-dark-800 dark:bg-white text-white dark:text-dark-800 flex items-center justify-center flex-shrink-0">
              <ShieldStar size={18} weight="fill" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-semibold text-dark-800 dark:text-white">Platform admin</span>
              <span className="block text-xs text-dark-800/55 dark:text-white/50 truncate">Whole marketplace · approvals, all orders</span>
            </span>
            <ArrowUpRight size={16} weight="bold" className="text-dark-800/50 dark:text-white/50 group-hover:text-dark-800 dark:group-hover:text-white flex-shrink-0" />
          </Link>
        )}
      </div>
    </div>
  )
}

// ─── Section list ────────────────────────────────────────────────────────────

interface SectionListProps {
  sections: NavSection[]
  activeTab: TabId
  /** 'rail' = compact, for the desktop sidebar and slide menu. 'hub' = roomy rows with hints, for the mobile home. */
  variant: 'rail' | 'hub'
  onNavigate?: () => void
}

export function SectionList({ sections, activeTab, variant, onNavigate }: SectionListProps) {
  if (variant === 'hub') {
    return (
      <div className="space-y-5">
        {sections.map(section => (
          <div key={section.title} className="space-y-1.5">
            <p className="px-1 text-xs font-semibold text-dark-800/55 dark:text-white/50">{section.title}</p>
            <div className="rounded-2xl border border-cream-200 dark:border-white/10 divide-y divide-cream-100 dark:divide-white/5 overflow-hidden bg-white dark:bg-dark-800">
              {section.items.map(item => {
                const ItemIcon = item.icon
                return (
                  <Link
                    key={item.id}
                    to={tabPath(item.id)}
                    onClick={onNavigate}
                    className="flex items-center gap-3 px-3 py-3 active:bg-cream-100 dark:active:bg-white/5 transition-colors"
                  >
                    <span className="w-9 h-9 rounded-xl bg-cream-100 dark:bg-white/5 text-dark-800/70 dark:text-white/70 flex items-center justify-center flex-shrink-0">
                      <ItemIcon size={18} weight="bold" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold text-dark-800 dark:text-white">{item.label}</span>
                      <span className="block text-xs text-dark-800/55 dark:text-white/50 truncate">{item.hint}</span>
                    </span>
                    {!!item.count && (
                      <span className="text-xs font-semibold text-dark-800/60 dark:text-white/60 tabular-nums">{item.count}</span>
                    )}
                    <CaretRight size={14} weight="bold" className="text-dark-800/30 dark:text-white/30 flex-shrink-0" />
                  </Link>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <nav className="space-y-4" aria-label="Account sections">
      {sections.map(section => (
        <div key={section.title} className="space-y-0.5">
          <p className="px-3 pb-1 text-xs font-semibold text-dark-800/55 dark:text-white/50">{section.title}</p>
          {section.items.map(item => {
            const active = activeTab === item.id
            const ItemIcon = item.icon
            return (
              <Link
                key={item.id}
                to={tabPath(item.id)}
                onClick={onNavigate}
                aria-current={active ? 'page' : undefined}
                className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm transition-colors ${
                  active
                    ? 'bg-dark-800 text-white dark:bg-white dark:text-dark-800 font-semibold'
                    : 'text-dark-800/75 dark:text-white/75 font-medium hover:bg-cream-100 dark:hover:bg-white/5'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <ItemIcon size={17} weight={active ? 'fill' : 'bold'} className="flex-shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {!!item.count && (
                  <span className={`text-xs tabular-nums ${active ? 'opacity-70' : 'text-dark-800/50 dark:text-white/50'}`}>
                    {item.count}
                  </span>
                )}
              </Link>
            )
          })}
        </div>
      ))}
    </nav>
  )
}

// ─── Profile chip + sidebar body (shared by rail and slide menu) ─────────────

interface SidebarBodyProps extends WorkspaceProps {
  profile: { display_name: string | null; email: string | null; avatar_url: string | null }
  initials: string
  sections: NavSection[]
  activeTab: TabId
  onSignOut: () => void
}

export function SidebarBody({
  profile, initials, store, isAdmin, sections, activeTab, onNavigate, onSignOut,
}: SidebarBodyProps) {
  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3 min-w-0">
        {profile.avatar_url ? (
          <img src={profile.avatar_url} alt="" className="w-11 h-11 rounded-full object-cover flex-shrink-0" />
        ) : (
          <div className="w-11 h-11 rounded-full bg-dark-800 dark:bg-white text-white dark:text-dark-800 font-semibold text-sm flex items-center justify-center flex-shrink-0">
            {initials}
          </div>
        )}
        <div className="min-w-0">
          <p className="text-sm font-semibold text-dark-800 dark:text-white truncate">{profile.display_name || 'Customer'}</p>
          <p className="text-xs text-dark-800/55 dark:text-white/50 truncate">{profile.email}</p>
        </div>
      </div>

      <WorkspaceSwitcher store={store} isAdmin={isAdmin} onNavigate={onNavigate} />

      <SectionList sections={sections} activeTab={activeTab} variant="rail" onNavigate={onNavigate} />

      <button
        type="button"
        onClick={onSignOut}
        className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-sm font-medium text-red-600 dark:text-red-400 hover:bg-red-500/10 transition-colors"
      >
        <SignOut size={17} weight="bold" />
        Sign out
      </button>
    </div>
  )
}
