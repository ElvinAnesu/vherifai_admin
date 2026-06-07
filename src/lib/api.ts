const BASE_URL = 'https://vherifai-xi.vercel.app/api/admin'

// ─── Types ────────────────────────────────────────────────────────────────────

export type BusinessCategory = {
  id: number
  name: string
  created_at: string
  updated_at: string
}

export type Paybill = {
  id: number
  created_at: string
  updated_at: string
  paybill: string
  business_id: number
  account_number: string | null
  payment_type: string | null
  send_money: string | null
}

export type TillNumber = {
  id: string
  created_at: string
  updated_at: string
  till_number: string
  business_id: number
  fraud_complaints: number
}

export type Business = {
  id: number
  created_at: string
  official_business_name: string | null
  trading_name: string | null
  category_id: number | null
  goods_services: string | null
  vf_business_categories?: BusinessCategory | null
  contact_number: string | null
  socialmedia: string | null
  location: string | null
  website: string | null
  social_media_handle: string | null
  source: string | null
  verification: string | null
  tracking: string | null
  notes: string | null
  vf_paybills?: Paybill[]
  vf_tillnumbers?: TillNumber[]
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
  paybills: number
  tillnumbers: number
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

async function requestNoBody(path: string, options: RequestInit = {}): Promise<void> {
  const res = await fetch(`${BASE_URL}${path}`, options)
  if (!res.ok) {
    const json = await res.json().catch(() => ({}))
    throw new Error((json as { error?: string }).error ?? `Request failed with status ${res.status}`)
  }
}

// ─── Stats ────────────────────────────────────────────────────────────────────

export function fetchStats(): Promise<Stats> {
  return request<Stats>('/stats')
}

export function fetchDailyActiveUsers(): Promise<DailyActiveUser[]> {
  return request<DailyActiveUser[]>('/daily-active-users')
}

// ─── Categories ───────────────────────────────────────────────────────────────

export function fetchCategories(): Promise<BusinessCategory[]> {
  return request<BusinessCategory[]>('/categories')
}

export function createCategory(name: string): Promise<BusinessCategory> {
  return request<BusinessCategory>('/categories', {
    method: 'POST',
    body: JSON.stringify({ name }),
  })
}

export function updateCategory(id: number, name: string): Promise<BusinessCategory> {
  return request<BusinessCategory>(`/categories/${id}`, {
    method: 'PUT',
    body: JSON.stringify({ name }),
  })
}

export async function deleteCategory(id: number): Promise<void> {
  await requestNoBody(`/categories/${id}`, { method: 'DELETE' })
}

// ─── Businesses ───────────────────────────────────────────────────────────────

export function fetchBusinesses(): Promise<Business[]> {
  return request<Business[]>('/businesses')
}

export function fetchBusiness(id: number): Promise<Business> {
  return request<Business>(`/businesses/${id}`)
}

export function createBusiness(payload: Record<string, string | number | null>): Promise<Business> {
  return request<Business>('/businesses', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateBusiness(
  id: number,
  payload: Record<string, string | number | null>,
): Promise<Business> {
  return request<Business>(`/businesses/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function deleteBusiness(id: number): Promise<void> {
  await requestNoBody(`/businesses/${id}`, { method: 'DELETE' })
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

// ─── Paybills ─────────────────────────────────────────────────────────────────

export function fetchPaybills(businessId: number): Promise<Paybill[]> {
  return request<Paybill[]>(`/businesses/${businessId}/paybills`)
}

export function createPaybill(
  businessId: number,
  payload: Record<string, string | null>,
): Promise<Paybill> {
  return request<Paybill>(`/businesses/${businessId}/paybills`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updatePaybill(
  id: number,
  payload: Record<string, string | null>,
): Promise<Paybill> {
  return request<Paybill>(`/paybills/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function deletePaybill(id: number): Promise<void> {
  await requestNoBody(`/paybills/${id}`, { method: 'DELETE' })
}

// ─── Till Numbers ─────────────────────────────────────────────────────────────

export function fetchTillNumbers(businessId: number): Promise<TillNumber[]> {
  return request<TillNumber[]>(`/businesses/${businessId}/tillnumbers`)
}

export function createTillNumber(
  businessId: number,
  payload: Record<string, string | number | null>,
): Promise<TillNumber> {
  return request<TillNumber>(`/businesses/${businessId}/tillnumbers`, {
    method: 'POST',
    body: JSON.stringify(payload),
  })
}

export function updateTillNumber(
  id: string,
  payload: Record<string, string | number | null>,
): Promise<TillNumber> {
  return request<TillNumber>(`/tillnumbers/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  })
}

export async function deleteTillNumber(id: string): Promise<void> {
  await requestNoBody(`/tillnumbers/${id}`, { method: 'DELETE' })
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
