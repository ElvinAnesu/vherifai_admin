import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchStats, fetchDailyActiveUsers, Stats, DailyActiveUser } from '../lib/api'

// ─── Bar Chart ────────────────────────────────────────────────────────────────

function DauChart({ data, loading }: { data: DailyActiveUser[]; loading: boolean }) {
  const [tooltip, setTooltip] = useState<{ day: string; users: number; x: number; y: number } | null>(null)

  const maxUsers = Math.max(...data.map((d) => d.users), 1)

  function formatDay(iso: string) {
    const d = new Date(iso + 'T00:00:00')
    return d.toLocaleDateString('en-KE', { weekday: 'short', month: 'short', day: 'numeric' })
  }

  function formatShortDay(iso: string) {
    const d = new Date(iso + 'T00:00:00')
    return d.toLocaleDateString('en-KE', { weekday: 'short' })
  }

  const CHART_H = 180
  const BAR_RADIUS = 5
  const PADDING = { top: 20, bottom: 40, left: 40, right: 16 }

  return (
    <div className="card p-6">
      <div className="flex items-center justify-between mb-5">
        <div>
          <h2 className="text-base font-semibold text-gray-900">Daily Active Users</h2>
          <p className="text-xs text-gray-400 mt-0.5">Unique users per day &mdash; last 7 days</p>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <span className="inline-block w-3 h-3 rounded-sm bg-brand-500" />
          Unique users
        </div>
      </div>

      {loading ? (
        <div className="flex items-end gap-3 h-[180px] px-2">
          {Array.from({ length: 7 }).map((_, i) => (
            <div
              key={i}
              className="flex-1 bg-gray-200 rounded-t animate-pulse"
              style={{ height: `${30 + Math.random() * 100}px` }}
            />
          ))}
        </div>
      ) : (
        <div className="relative" onMouseLeave={() => setTooltip(null)}>
          <svg
            width="100%"
            viewBox={`0 0 700 ${CHART_H + PADDING.top + PADDING.bottom}`}
            preserveAspectRatio="none"
            className="overflow-visible"
          >
            {/* Y-axis grid lines + labels */}
            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const y = PADDING.top + CHART_H - frac * CHART_H
              const val = Math.round(frac * maxUsers)
              return (
                <g key={frac}>
                  <line
                    x1={PADDING.left}
                    x2={700 - PADDING.right}
                    y1={y}
                    y2={y}
                    stroke="#e5e7eb"
                    strokeWidth="1"
                    strokeDasharray={frac === 0 ? undefined : '4 3'}
                  />
                  <text
                    x={PADDING.left - 6}
                    y={y + 4}
                    textAnchor="end"
                    fontSize="11"
                    fill="#9ca3af"
                  >
                    {val}
                  </text>
                </g>
              )
            })}

            {/* Bars */}
            {data.map((d, i) => {
              const slotW = (700 - PADDING.left - PADDING.right) / data.length
              const barW = slotW * 0.55
              const x = PADDING.left + i * slotW + (slotW - barW) / 2
              const barH = data.length === 0 ? 0 : (d.users / maxUsers) * CHART_H
              const y = PADDING.top + CHART_H - barH

              return (
                <g
                  key={d.day}
                  onMouseEnter={(e) => {
                    const rect = (e.currentTarget as SVGGElement)
                      .closest('svg')!
                      .getBoundingClientRect()
                    setTooltip({
                      day: d.day,
                      users: d.users,
                      x: e.clientX - rect.left,
                      y: e.clientY - rect.top,
                    })
                  }}
                  style={{ cursor: 'default' }}
                >
                  {/* Hover hit area */}
                  <rect
                    x={x}
                    y={PADDING.top}
                    width={barW}
                    height={CHART_H}
                    fill="transparent"
                  />
                  {/* Actual bar */}
                  {barH > 0 && (
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      rx={BAR_RADIUS}
                      ry={BAR_RADIUS}
                      fill="url(#barGrad)"
                      className="transition-opacity hover:opacity-80"
                    />
                  )}
                  {barH === 0 && (
                    <rect
                      x={x}
                      y={PADDING.top + CHART_H - 3}
                      width={barW}
                      height={3}
                      rx={2}
                      fill="#e5e7eb"
                    />
                  )}
                  {/* X-axis label */}
                  <text
                    x={x + barW / 2}
                    y={PADDING.top + CHART_H + 18}
                    textAnchor="middle"
                    fontSize="11"
                    fill="#6b7280"
                  >
                    {formatShortDay(d.day)}
                  </text>
                  <text
                    x={x + barW / 2}
                    y={PADDING.top + CHART_H + 32}
                    textAnchor="middle"
                    fontSize="10"
                    fill="#9ca3af"
                  >
                    {d.day.slice(5)} {/* MM-DD */}
                  </text>
                  {/* Value label above bar */}
                  {d.users > 0 && (
                    <text
                      x={x + barW / 2}
                      y={y - 5}
                      textAnchor="middle"
                      fontSize="11"
                      fontWeight="600"
                      fill="#16a34a"
                    >
                      {d.users}
                    </text>
                  )}
                </g>
              )
            })}

            {/* Gradient definition */}
            <defs>
              <linearGradient id="barGrad" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#22c55e" />
                <stop offset="100%" stopColor="#16a34a" />
              </linearGradient>
            </defs>
          </svg>

          {/* Tooltip */}
          {tooltip && (
            <div
              className="absolute z-10 pointer-events-none bg-gray-900 text-white text-xs rounded-lg px-3 py-2 shadow-lg whitespace-nowrap"
              style={{ left: tooltip.x + 12, top: tooltip.y - 36 }}
            >
              <p className="font-semibold">{formatDay(tooltip.day)}</p>
              <p className="text-gray-300">
                {tooltip.users} unique user{tooltip.users !== 1 ? 's' : ''}
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  )
}

// ─── Dashboard Page ───────────────────────────────────────────────────────────

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats>({ businesses: 0, paybills: 0, tillnumbers: 0, fraudReports: 0, reviews: 0, uniqueUsers: 0 })
  const [dauData, setDauData] = useState<DailyActiveUser[]>([])
  const [statsLoading, setStatsLoading] = useState(true)
  const [dauLoading, setDauLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchStats()
      .then(setStats)
      .catch((err: Error) => setError(err.message))
      .finally(() => setStatsLoading(false))

    fetchDailyActiveUsers()
      .then(setDauData)
      .catch(() => {/* chart shows empty gracefully */})
      .finally(() => setDauLoading(false))
  }, [])

  const cards = [
    {
      label: 'Registered Businesses',
      value: stats.businesses,
      to: '/businesses',
      color: 'bg-brand-500',
      icon: (
        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
        </svg>
      ),
    },
    {
      label: 'Fraud Reports',
      value: stats.fraudReports,
      to: '/fraud-reports',
      color: 'bg-red-500',
      icon: (
        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      ),
    },
    {
      label: 'Reviews',
      value: stats.reviews,
      to: '/reviews',
      color: 'bg-blue-500',
      icon: (
        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
        </svg>
      ),
    },
    {
      label: 'Unique Users',
      value: stats.uniqueUsers,
      to: null,
      color: 'bg-emerald-500',
      icon: (
        <svg className="w-6 h-6 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
        </svg>
      ),
    },
  ]

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 text-sm mt-1">Overview of your Vherifai data</p>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
          Failed to load stats: {error}
        </div>
      )}

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6 mb-8">
        {cards.map((card) => (
          <div key={card.label} className="card p-6">
            <div className="flex items-center justify-between mb-4">
              <div className={`w-10 h-10 rounded-xl ${card.color} flex items-center justify-center`}>
                {card.icon}
              </div>
              {card.to && (
                <Link to={card.to} className="text-xs text-brand-600 font-medium hover:underline">
                  View all
                </Link>
              )}
            </div>
            <p className="text-3xl font-bold text-gray-900">
              {statsLoading ? (
                <span className="inline-block w-12 h-7 bg-gray-200 rounded animate-pulse" />
              ) : (
                card.value
              )}
            </p>
            <p className="text-sm text-gray-500 mt-1">{card.label}</p>
          </div>
        ))}
      </div>

      {/* DAU Chart */}
      <div className="mb-8">
        <DauChart data={dauData} loading={dauLoading} />
      </div>

      {/* Quick actions */}
      <div className="card p-6">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Quick Actions</h2>
        <div className="flex flex-wrap gap-3">
          <Link to="/businesses" className="btn-primary">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
            </svg>
            Edit Businesses
          </Link>
          <Link to="/fraud-reports" className="btn-danger">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            Submit Fraud Report
          </Link>
          <Link to="/reviews" className="btn-secondary">
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
            Submit Review
          </Link>
        </div>
      </div>
    </div>
  )
}
