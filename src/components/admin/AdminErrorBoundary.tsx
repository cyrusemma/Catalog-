import { Component, type ReactNode } from 'react'

/**
 * Keeps one broken page (for example a malformed order row) from blanking the
 * whole admin. The sidebar stays usable and the error is shown in place.
 * Reset by giving it a new `key` (the layout uses the current path).
 */
export default class AdminErrorBoundary extends Component<{ children: ReactNode }, { error: Error | null }> {
  state = { error: null as Error | null }

  static getDerivedStateFromError(error: Error) {
    return { error }
  }

  componentDidCatch(error: Error) {
    console.error('Admin page crashed:', error)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="p-6 sm:p-10">
        <div className="max-w-lg rounded-2xl border border-red-100 bg-white p-6">
          <h1 className="text-lg font-bold text-gray-900">This page couldn't load</h1>
          <p className="mt-1.5 text-sm text-gray-600">
            Something in the data for this page caused an error. The rest of the dashboard still works.
          </p>
          <p className="mt-3 rounded-lg bg-gray-50 px-3 py-2 font-mono text-xs text-gray-500 break-words">
            {this.state.error.message}
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-4 rounded-xl bg-brand-400 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-500"
          >
            Reload page
          </button>
        </div>
      </div>
    )
  }
}
