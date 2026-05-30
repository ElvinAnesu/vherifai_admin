const BASE_URL = 'https://vherifai-xi.vercel.app/api/admin'

// ─── Types ────────────────────────────────────────────────────────────────────

export type Business = {
  id: number
  created_at: string
  payment_type: string | null
  paybill: string | null
  account_number: string | null
  send_money: string | null
  official_business_name: string | null
  trading_name: string | null
  business_category: string | null
  goods_services: string | null
  contact_number: string | null
  socialmedia: string | null
  location: string | null
  website: string | null
  social_media_handle: string | null
  source: string | null
  verification: string | null
  tracking: string | null
  notes: string | null
}

export type FraudReport = {
  id: number
  created_at: string
  till_number: string
  description: string
  reported_by: string
}

export type Review = {
  id: number
  created_at: string
  review: string | null
  userp: string | null
  paybill: string | null
}

export type Stats = {
  businesses: number
  fraudReports: number
  reviews: number
  uniqueUsers: number
}

export type DailyActiveUser = {
  day: string
  users: number
}

export type ImportResult = {
  message: string
  imported: number
  skipped: number
}

// ─── Core fetch helper ────────────────────────────────────────────────────────

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  const json = await res.json()
  if (!res.ok) throw new Error(json?.error ?? `Request failed with status ${res.status}`)
  return json as T
}

// ─── Stats ────────────────────────────────────────────────────────────────────

export function fetchStats(): Promise<Stats> {
  return request<Stats>('/stats')
}

export function fetchDailyActiveUsers(): Promise<DailyActiveUser[]> {
  return request<DailyActiveUser[]>('/daily-active-users')
}

// ─── Businesses ───────────────────────────────────────────────────────────────

export function fetchBusinesses(): Promise<Business[]> {
  return request<Business[]>('/businesses')
}

export function createBusiness(payload: Record<string, string | null>): Promise<Business> {
  return request<Business>('/businesses', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateBusiness(
  id: number,
  payload: Record<string, string | null>,
): Promise<Business> {
  return request<Business>(`/businesses/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function deleteBusiness(id: number): Promise<void> {
  const res = await fetch(`${BASE_URL}/businesses/${id}`, { method: 'DELETE' })
  if (!res.ok) {
    const json = await res.json().catch(() => ({}))
    throw new Error((json as { error?: string }).error ?? `Delete failed with status ${res.status}`)
  }
}

export async function importBusinessesExcel(file: File): Promise<ImportResult> {
  const formData = new FormData()
  formData.append('file', file)

  const res = await fetch(`${BASE_URL}/businesses/import`, {
    method: 'POST',
    body: formData,
  })
  const json = await res.json()
  if (!res.ok) throw new Error(json?.error ?? `Import failed with status ${res.status}`)
  return json as ImportResult
}

// ─── Fraud Reports ────────────────────────────────────────────────────────────

export function fetchFraudReports(): Promise<FraudReport[]> {
  return request<FraudReport[]>('/fraud-reports')
}

export function createFraudReport(data: {
  till_number: string
  description: string
  reported_by: string
}): Promise<FraudReport> {
  return request<FraudReport>('/fraud-reports', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}

// ─── Reviews ──────────────────────────────────────────────────────────────────

export function fetchReviews(): Promise<Review[]> {
  return request<Review[]>('/reviews')
}

export function createReview(data: {
  paybill: string
  review: string
  userp: string | null
}): Promise<Review> {
  return request<Review>('/reviews', {
    method: 'POST',
    body: JSON.stringify(data),
  })
}
