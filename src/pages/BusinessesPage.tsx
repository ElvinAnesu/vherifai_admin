import { useEffect, useState, useRef, FormEvent } from 'react'
import { fetchBusinesses, createBusiness, updateBusiness, deleteBusiness, importBusinessesExcel, Business } from '../lib/api'
import Pagination from '../components/Pagination'

const PAGE_SIZE = 10

const FIELDS: { key: keyof Business; label: string; required?: boolean }[] = [
  { key: 'official_business_name', label: 'Official Business Name' },
  { key: 'trading_name', label: 'Trading Name' },
  { key: 'paybill', label: 'Paybill Number', required: true },
  { key: 'account_number', label: 'Account Number' },
  { key: 'send_money', label: 'Send Money Number' },
  { key: 'payment_type', label: 'Payment Type' },
  { key: 'business_category', label: 'Business Category' },
  { key: 'goods_services', label: 'Goods / Services' },
  { key: 'contact_number', label: 'Contact Number' },
  { key: 'location', label: 'Location' },
  { key: 'website', label: 'Website' },
  { key: 'social_media_handle', label: 'Social Media Handle' },
  { key: 'socialmedia', label: 'Social Media Platform' },
  { key: 'source', label: 'Source' },
  { key: 'verification', label: 'Verification Status' },
  { key: 'tracking', label: 'Tracking' },
  { key: 'notes', label: 'Notes' },
]

type FormState = Record<string, string>
type PanelMode = 'edit' | 'add' | null

function blankForm(): FormState {
  const obj: FormState = {}
  FIELDS.forEach((f) => { obj[f.key as string] = '' })
  return obj
}

function buildPayload(form: FormState): Record<string, string | null> {
  const payload: Record<string, string | null> = {}
  FIELDS.forEach((f) => {
    const val = form[f.key as string] ?? ''
    payload[f.key as string] = val.trim() === '' ? null : val.trim()
  })
  return payload
}

export default function BusinessesPage() {
  const [businesses, setBusinesses] = useState<Business[]>([])
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const [panelMode, setPanelMode] = useState<PanelMode>(null)
  const [selected, setSelected] = useState<Business | null>(null)
  const [form, setForm] = useState<FormState>(blankForm())
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const [importing, setImporting] = useState(false)
  const [importMsg, setImportMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    loadBusinesses()
  }, [])

  useEffect(() => { setPage(1) }, [search])

  async function loadBusinesses() {
    setLoading(true)
    setFetchError(null)
    try {
      const data = await fetchBusinesses()
      setBusinesses(data)
    } catch (err: unknown) {
      setFetchError(err instanceof Error ? err.message : 'Failed to load businesses')
    } finally {
      setLoading(false)
    }
  }

  function openAdd() {
    setPanelMode('add')
    setSelected(null)
    setForm(blankForm())
    setSaveMsg(null)
  }

  function openEdit(biz: Business) {
    setPanelMode('edit')
    setSelected(biz)
    const copy: FormState = {}
    FIELDS.forEach((f) => { copy[f.key as string] = (biz[f.key as keyof Business] as string) ?? '' })
    setForm(copy)
    setSaveMsg(null)
  }

  function closePanel() {
    setPanelMode(null)
    setSelected(null)
    setForm(blankForm())
    setSaveMsg(null)
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setSaveMsg(null)

    try {
      if (panelMode === 'add') {
        await createBusiness(buildPayload(form))
        setSaveMsg({ type: 'success', text: 'Business created successfully.' })
      } else if (panelMode === 'edit' && selected) {
        await updateBusiness(selected.id, buildPayload(form))
        setSaveMsg({ type: 'success', text: 'Business updated successfully.' })
      }
      await loadBusinesses()
    } catch (err: unknown) {
      setSaveMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Operation failed',
      })
    } finally {
      setSaving(false)
    }
  }

  async function handleExcelUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    if (!file) return
    e.target.value = ''

    setImporting(true)
    setImportMsg(null)

    try {
      const result = await importBusinessesExcel(file)
      setImportMsg({
        type: 'success',
        text: `${result.message}${result.skipped > 0 ? ` (${result.skipped} row(s) skipped — missing paybill)` : ''}`,
      })
      await loadBusinesses()
    } catch (err: unknown) {
      setImportMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Import failed',
      })
    } finally {
      setImporting(false)
    }
  }

  async function handleDelete() {
    if (!selected) return
    setDeleting(true)
    try {
      await deleteBusiness(selected.id)
      setConfirmDelete(false)
      closePanel()
      await loadBusinesses()
    } catch (err: unknown) {
      setSaveMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete business',
      })
      setConfirmDelete(false)
    } finally {
      setDeleting(false)
    }
  }

  const filtered = businesses.filter((b) => {
    const q = search.toLowerCase()
    return (
      (b.official_business_name ?? '').toLowerCase().includes(q) ||
      (b.paybill ?? '').toLowerCase().includes(q) ||
      (b.trading_name ?? '').toLowerCase().includes(q)
    )
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <div className="p-8">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Registered Businesses</h1>
          <p className="text-gray-500 text-sm mt-1">
            {businesses.length} record{businesses.length !== 1 ? 's' : ''} &mdash; click any row to edit
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {/* Import Excel */}
          <input
            ref={fileInputRef}
            type="file"
            accept=".xlsx,.xls"
            className="hidden"
            onChange={handleExcelUpload}
          />
          <button
            className="btn-secondary"
            onClick={() => fileInputRef.current?.click()}
            disabled={importing}
          >
            {importing ? (
              <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
            ) : (
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
              </svg>
            )}
            {importing ? 'Importing...' : 'Import Excel'}
          </button>

          {/* Add Business */}
          <button className="btn-primary" onClick={openAdd}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
            </svg>
            Add Business
          </button>
        </div>
      </div>

      {/* Import feedback */}
      {importMsg && (
        <div className={`mb-4 flex items-start gap-2 rounded-lg px-4 py-3 text-sm ${importMsg.type === 'success' ? 'bg-green-50 border border-green-200 text-green-700' : 'bg-red-50 border border-red-200 text-red-700'}`}>
          <svg className="w-4 h-4 flex-shrink-0 mt-0.5" fill="currentColor" viewBox="0 0 20 20">
            {importMsg.type === 'success' ? (
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            ) : (
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            )}
          </svg>
          <div>
            <span className="font-medium">{importMsg.type === 'success' ? 'Import successful' : 'Import failed'}:</span>{' '}
            {importMsg.text}
          </div>
          <button className="ml-auto text-current opacity-60 hover:opacity-100" onClick={() => setImportMsg(null)}>
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* Fetch error */}
      {fetchError && (
        <div className="mb-4 flex items-center gap-2 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
          </svg>
          {fetchError}
        </div>
      )}

      {/* Excel format hint */}
      <div className="mb-4 rounded-lg bg-blue-50 border border-blue-100 px-4 py-3 text-xs text-blue-700">
        <span className="font-semibold">Excel import:</span> The first row must be a header row. Supported columns:&nbsp;
        <span className="font-mono">paybill</span> (required),&nbsp;
        <span className="font-mono">official_business_name</span>,&nbsp;
        <span className="font-mono">trading_name</span>,&nbsp;
        <span className="font-mono">payment_type</span>,&nbsp;
        <span className="font-mono">business_category</span>,&nbsp;
        <span className="font-mono">contact_number</span>,&nbsp;
        <span className="font-mono">location</span>, and more. Existing paybills will be updated.
      </div>

      {/* Search */}
      <div className="mb-4">
        <div className="relative max-w-sm">
          <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            className="input pl-9"
            placeholder="Search by name or paybill..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-5 py-3.5 text-left font-semibold text-gray-600">Business Name</th>
                <th className="px-5 py-3.5 text-left font-semibold text-gray-600">Trading Name</th>
                <th className="px-5 py-3.5 text-left font-semibold text-gray-600">Paybill</th>
                <th className="px-5 py-3.5 text-left font-semibold text-gray-600">Payment Type</th>
                <th className="px-5 py-3.5 text-left font-semibold text-gray-600">Verification</th>
                <th className="px-5 py-3.5 text-left font-semibold text-gray-600">Category</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {loading ? (
                Array.from({ length: PAGE_SIZE }).map((_, i) => (
                  <tr key={i}>
                    {Array.from({ length: 6 }).map((__, j) => (
                      <td key={j} className="px-5 py-4">
                        <div className="h-4 bg-gray-200 rounded animate-pulse" />
                      </td>
                    ))}
                  </tr>
                ))
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-gray-400">
                    {search ? 'No businesses match your search.' : 'No businesses found.'}
                  </td>
                </tr>
              ) : (
                paginated.map((biz) => (
                  <tr
                    key={biz.id}
                    onClick={() => openEdit(biz)}
                    className="cursor-pointer hover:bg-brand-50 transition-colors"
                  >
                    <td className="px-5 py-4 font-medium text-gray-900">{biz.official_business_name ?? '—'}</td>
                    <td className="px-5 py-4 text-gray-600">{biz.trading_name ?? '—'}</td>
                    <td className="px-5 py-4">
                      <span className="font-mono text-brand-700 font-semibold">{biz.paybill ?? '—'}</span>
                    </td>
                    <td className="px-5 py-4 text-gray-600">{biz.payment_type ?? '—'}</td>
                    <td className="px-5 py-4">
                      {biz.verification ? (
                        <span className="badge-green">{biz.verification}</span>
                      ) : (
                        <span className="badge-yellow">Pending</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-gray-600">{biz.business_category ?? '—'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          page={page}
          totalPages={totalPages}
          totalItems={filtered.length}
          pageSize={PAGE_SIZE}
          onPage={setPage}
        />
      </div>

      {/* Delete confirmation modal */}
      {confirmDelete && selected && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl overflow-hidden">
            {/* Header */}
            <div className="flex items-center gap-3 px-6 py-5 border-b">
              <div className="w-10 h-10 rounded-full bg-red-100 flex items-center justify-center flex-shrink-0">
                <svg className="w-5 h-5 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </div>
              <div>
                <h3 className="text-base font-bold text-gray-900">Delete Business</h3>
                <p className="text-xs text-gray-500 mt-0.5">This action cannot be undone</p>
              </div>
            </div>

            {/* Body */}
            <div className="px-6 py-5">
              <p className="text-sm text-gray-600">
                You are about to permanently delete:
              </p>
              <div className="mt-3 rounded-lg bg-gray-50 border border-gray-200 px-4 py-3 space-y-1">
                <p className="text-sm font-semibold text-gray-900">
                  {selected.official_business_name ?? selected.trading_name ?? '(Unnamed business)'}
                </p>
                <p className="text-xs text-gray-500 font-mono">
                  Paybill: {selected.paybill ?? '—'}
                </p>
              </div>
              <p className="mt-3 text-sm text-gray-500">
                All data for this record will be removed from the database and cannot be recovered.
              </p>
            </div>

            {/* Footer */}
            <div className="flex gap-3 px-6 py-4 border-t bg-gray-50">
              <button
                type="button"
                onClick={() => setConfirmDelete(false)}
                disabled={deleting}
                className="btn-secondary flex-1 justify-center"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="btn-danger flex-1 justify-center"
              >
                {deleting && (
                  <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                  </svg>
                )}
                {deleting ? 'Deleting...' : 'Delete permanently'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit slide-over panel */}
      {panelMode && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/40 backdrop-blur-sm" onClick={closePanel} />
          <div className="w-full max-w-xl bg-white shadow-2xl flex flex-col overflow-hidden">
            {/* Panel header */}
            <div className="flex items-center justify-between px-6 py-4 border-b bg-gray-50">
              <div>
                <h2 className="text-base font-bold text-gray-900">
                  {panelMode === 'add' ? 'Add New Business' : 'Edit Business'}
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {panelMode === 'add' ? 'Fill in the fields below to create a new record' : `ID #${selected?.id}`}
                </p>
              </div>
              <button onClick={closePanel} className="text-gray-400 hover:text-gray-600 transition">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            {/* Form body */}
            <form id="biz-form" onSubmit={handleSave} className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
              {FIELDS.map((f) => (
                <div key={f.key as string}>
                  <label className="label">
                    {f.label}
                    {f.required && <span className="text-red-500 ml-1">*</span>}
                  </label>
                  <input
                    className="input"
                    value={form[f.key as string] ?? ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, [f.key as string]: e.target.value }))}
                    required={f.required}
                    placeholder={`Enter ${f.label.toLowerCase()}`}
                  />
                </div>
              ))}
            </form>

            {/* Panel footer */}
            <div className="px-6 py-4 border-t bg-gray-50">
              {saveMsg && (
                <div className={`mb-3 flex items-center gap-2 rounded-lg px-3 py-2 text-sm ${saveMsg.type === 'success' ? 'bg-green-50 border border-green-200 text-green-700' : 'bg-red-50 border border-red-200 text-red-700'}`}>
                  <svg className="w-4 h-4 flex-shrink-0" fill="currentColor" viewBox="0 0 20 20">
                    {saveMsg.type === 'success' ? (
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                    ) : (
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    )}
                  </svg>
                  {saveMsg.text}
                </div>
              )}

              {/* Delete button row (edit mode only) */}
              {panelMode === 'edit' && (
                <div className="mb-3">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="flex items-center gap-2 text-sm font-medium text-red-600 hover:text-red-700 transition-colors"
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Delete this business
                  </button>
                </div>
              )}

              <div className="flex gap-3">
                <button type="button" onClick={closePanel} className="btn-secondary flex-1 justify-center">
                  Cancel
                </button>
                <button type="submit" form="biz-form" disabled={saving} className="btn-primary flex-1 justify-center">
                  {saving && (
                    <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                    </svg>
                  )}
                  {saving ? 'Saving...' : panelMode === 'add' ? 'Create Business' : 'Save Changes'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
