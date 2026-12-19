import { useSyncExternalStore } from 'react'
import { getIsServerSlow, subscribeToSlowServer } from '../../services/serverStatus'
import LoadingSpinner from './LoadingSpinner'

// Covers the page while the server starts up after being idle, so a slow first
// visit reads as "loading" rather than "broken".
export default function ServerWakeNotice() {
  const isSlow = useSyncExternalStore(subscribeToSlowServer, getIsServerSlow)
  if (!isSlow) return null

  return (
    <div role="status" className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
      <div className="flex w-full max-w-sm flex-col items-center gap-4 rounded-xl bg-white p-8 text-center shadow-xl">
        <img src="/logo.png" alt="Congo Logistics" className="h-12 w-auto" />
        <LoadingSpinner size="lg" />
        <div>
          <p className="font-semibold text-slate-900">Getting things ready...</p>
          <p className="mt-1 text-sm text-slate-500">
            The first visit can take up to a minute. Please keep this page open.
          </p>
        </div>
      </div>
    </div>
  )
}
