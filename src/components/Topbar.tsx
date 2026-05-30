import { useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

const PAGE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/businesses': 'Registered Businesses',
  '/fraud-reports': 'Fraud Reports',
  '/reviews': 'Business Reviews',
}

export default function Topbar() {
  const { logout } = useAuth()
  const { pathname } = useLocation()

  const title = PAGE_TITLES[pathname] ?? 'Vherifai Admin'

  return (
    <header className="fixed top-0 left-64 right-0 h-14 bg-white border-b border-gray-200 flex items-center justify-between px-6 z-20">
      {/* Page title */}
      <h2 className="text-sm font-semibold text-gray-700 tracking-wide">{title}</h2>

      {/* User info + sign out */}
      <div className="flex items-center gap-3">
        <div className="text-right hidden sm:block">
          <p className="text-sm font-semibold text-gray-800 leading-tight">Admin</p>
          <p className="text-xs text-gray-400">Administrator</p>
        </div>
        <div className="w-8 h-8 rounded-full bg-brand-600 flex items-center justify-center text-xs font-bold text-white flex-shrink-0">
          A
        </div>
        <div className="w-px h-6 bg-gray-200" />
        <button
          onClick={logout}
          title="Sign out"
          className="flex items-center gap-1.5 text-sm text-gray-500 hover:text-red-600 transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
          </svg>
          <span className="hidden sm:inline">Sign out</span>
        </button>
      </div>
    </header>
  )
}
