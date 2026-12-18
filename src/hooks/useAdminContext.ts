import { useQuery } from '@tanstack/react-query'
import { supabase } from '../lib/supabase'
import { useManagedStore } from '../store/managedStoreStore'

export interface AdminContextData {
  isAdmin: boolean
  storeId: string | null
  approvalStatus: string | null
  adminWhatsapp: string
  currency: string
  /** True when a platform admin is running a client's store. */
  managing: boolean
}

export function useAdminContext() {
  const managedId = useManagedStore(s => s.store?.id ?? null)

  return useQuery<AdminContextData>({
    queryKey: ['admin-user-context', managedId],
    queryFn: async () => {
      const { data: sessionData } = await supabase.auth.getSession()
      const user = sessionData.session?.user
      const platformAdmin = user?.app_metadata?.role === 'admin'
      const managing = platformAdmin && !!managedId
      let storeId: string | null = null
      let approvalStatus: string | null = null
      let storeCurrency: string | null = null

      if (user && (!platformAdmin || managing)) {
        const query = supabase.from('stores').select('id, approval_status, currency')
        const { data: store } = await (managing
          ? query.eq('id', managedId!)
          : query.eq('owner_id', user.id)
        ).maybeSingle()
        if (store) {
          storeId = store.id
          approvalStatus = store.approval_status
          storeCurrency = store.currency
        }
      }

      // Default fallback settings
      let adminWhatsapp = '233000000000'
      try {
        const { data: settings } = await supabase.from('store_settings').select('whatsapp_number').single()
        if (settings?.whatsapp_number) {
          adminWhatsapp = settings.whatsapp_number
        }
      } catch {
        // Fallback if settings table is empty or error occurs
      }

      return {
        // While managing, screens behave exactly as they do for the store's owner.
        isAdmin: platformAdmin && !managing,
        storeId,
        approvalStatus,
        adminWhatsapp,
        currency: storeCurrency || 'GHS',
        managing,
      }
    },
    staleTime: 1000 * 60 * 15, // Cache the admin/store context lookup for 15 minutes
  })
}
