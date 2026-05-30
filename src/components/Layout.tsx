import { Outlet } from 'react-router-dom'
import Sidebar from './Sidebar'
import Topbar from './Topbar'

export default function Layout() {
  return (
    <div className="min-h-screen bg-gray-50">
      <Sidebar />
      <Topbar />
      {/* Content area: offset left by sidebar width, top by topbar height */}
      <main className="ml-64 pt-14 min-h-screen overflow-auto">
        <Outlet />
      </main>
    </div>
  )
}
