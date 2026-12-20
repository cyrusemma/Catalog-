import { useNavigate } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { useManagedStore } from '../../store/managedStoreStore'

/** Shown on every admin/merchant screen while an admin is running a client's store. */
export default function ManagingBanner() {
  const managed = useManagedStore(s => s.store)
  const stop = useManagedStore(s => s.stop)
  const navigate = useNavigate()
  const qc = useQueryClient()
  if (!managed) return null

  const exit = () => {
    stop()
    qc.invalidateQueries()
    navigate(managed.own ? '/admin' : '/admin/approvals')
  }

  return (
    <div className="bg-emerald-700 text-white text-sm">
      <div className="max-w-6xl mx-auto px-4 py-2 flex items-center gap-3">
        <span className="flex-1 min-w-0 truncate">
          {managed.own
            ? <>You’re in your own shop, <span className="font-semibold">{managed.name}</span>.</>
            : <>You’re managing <span className="font-semibold">{managed.name}</span> for a client. Changes go live on their shop.</>}
        </span>
        <button type="button" onClick={exit} className="flex-shrink-0 h-8 px-3 rounded-lg bg-white/15 hover:bg-white/25 font-semibold">
          Back to platform admin
        </button>
      </div>
    </div>
  )
}
