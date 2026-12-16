import { useEffect } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { supabase } from '../../lib/supabase'
import { useCustomerSession } from '../../hooks/useCustomerSession'
import { WANTS_DEALS_KEY } from '../../lib/welcomeDeal'
import { PUSH_PROMPT_DISMISSED_KEY } from './PushPromptModal'

/**
 * Applies the "Send me deals and new arrivals" choice from sign-up once the
 * customer is actually signed in: it records the opt-in on their profile and
 * makes sure the alerts prompt (with the welcome code) shows right away.
 * Renders nothing.
 */
export default function DealsOptInSync() {
  const { isLoggedIn, user } = useCustomerSession()
  const qc = useQueryClient()

  useEffect(() => {
    if (!isLoggedIn || !user) return
    if (localStorage.getItem(WANTS_DEALS_KEY) !== '1') return
    localStorage.removeItem(WANTS_DEALS_KEY)
    localStorage.removeItem(PUSH_PROMPT_DISMISSED_KEY)
    supabase
      .from('profiles')
      .update({ notify_new_arrivals: true })
      .eq('id', user.id)
      .then(({ error }) => {
        if (error) console.warn('Could not save deals opt-in:', error.message)
        qc.invalidateQueries({ queryKey: ['customer-profile'] })
      })
  }, [isLoggedIn, user, qc])

  return null
}
