import { useEffect, useState, useRef, FormEvent } from 'react'
import {
  fetchBusinesses,
  createBusiness,
  updateBusiness,
  deleteBusiness,
  importBusinessesExcel,
  createPaybill,
  updatePaybill,
  deletePaybill,
  createTillNumber,
  updateTillNumber,
  deleteTillNumber,
  fetchCategories,
  Business,
  BusinessCategory,
  Paybill,
  TillNumber,
} from '../lib/api'
import Pagination from '../components/Pagination'

const PAGE_SIZE = 10

const BUSINESS_FIELDS: { key: keyof Business; label: string; required?: boolean }[] = [
  { key: 'official_business_name', label: 'Official Business Name', required: true },
  { key: 'trading_name', label: 'Trading Name' },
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

const PAYBILL_FIELDS: { key: 'paybill' | 'account_number' | 'payment_type' | 'send_money'; label: string; required?: boolean }[] = [
  { key: 'paybill', label: 'Paybill Number', required: true },
  { key: 'account_number', label: 'Account Number' },
  { key: 'payment_type', label: 'Payment Type' },
  { key: 'send_money', label: 'Send Money Number' },
]

const TILL_FIELDS: { key: 'till_number' | 'fraud_complaints'; label: string; required?: boolean }[] = [
  { key: 'till_number', label: 'Till Number', required: true },
  { key: 'fraud_complaints', label: 'Fraud Complaints' },
]

type FormState = Record<string, string>
type PanelMode = 'edit' | 'add' | null

function blankForm(): FormState {
  const obj: FormState = {}
  BUSINESS_FIELDS.forEach((f) => { obj[f.key as string] = '' })
  return obj
}

function blankPaybillForm(): FormState {
  const obj: FormState = {}
  PAYBILL_FIELDS.forEach((f) => { obj[f.key] = '' })
  return obj
}

function blankTillForm(): FormState {
  const obj: FormState = {}
  TILL_FIELDS.forEach((f) => { obj[f.key] = f.key === 'fraud_complaints' ? '0' : '' })
  return obj
}

function buildBusinessPayload(form: FormState): Record<string, string | number | null> {
  const payload: Record<string, string | number | null> = {}
  BUSINESS_FIELDS.forEach((f) => {
    const val = form[f.key as string] ?? ''
    payload[f.key as string] = val.trim() === '' ? null : val.trim()
  })
  const categoryId = form.category_id ? Number(form.category_id) : null
  payload.category_id = Number.isFinite(categoryId) ? categoryId : null
  return payload
}

function categoryLabel(biz: Business): string {
  return biz.vf_business_categories?.name ?? '—'
}

function buildPaybillPayload(form: FormState): Record<string, string | null> {
  const payload: Record<string, string | null> = {}
  PAYBILL_FIELDS.forEach((f) => {
    const val = form[f.key] ?? ''
    payload[f.key] = val.trim() === '' ? null : val.trim()
  })
  return payload
}

function buildTillPayload(form: FormState): Record<string, string | number | null> {
  const complaints = Number(form.fraud_complaints ?? '0')
  return {
    till_number: (form.till_number ?? '').trim() || null,
    fraud_complaints: Number.isFinite(complaints) ? complaints : 0,
  }
}

export default function BusinessesPage() {
  const [businesses, setBusinesses] = useState<Business[]>([])
  const [categories, setCategories] = useState<BusinessCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const [panelMode, setPanelMode] = useState<PanelMode>(null)
  const [selected, setSelected] = useState<Business | null>(null)
  const [form, setForm] = useState<FormState>(blankForm())
  const [saving, setSaving] = useState(false)
  const [saveMsg, setSaveMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const [paybills, setPaybills] = useState<Paybill[]>([])
  const [paybillForm, setPaybillForm] = useState<FormState>(blankPaybillForm())
  const [editingPaybill, setEditingPaybill] = useState<Paybill | null>(null)
  const [paybillSaving, setPaybillSaving] = useState(false)
  const [paybillMsg, setPaybillMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const [tillNumbers, setTillNumbers] = useState<TillNumber[]>([])
  const [tillForm, setTillForm] = useState<FormState>(blankTillForm())
  const [editingTill, setEditingTill] = useState<TillNumber | null>(null)
  const [tillSaving, setTillSaving] = useState(false)
  const [tillMsg, setTillMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const [importing, setImporting] = useState(false)
  const [importMsg, setImportMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)

  useEffect(() => {
    loadBusinesses()
    fetchCategories().then(setCategories).catch(() => {})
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

  function resetPaymentForms() {
    setPaybills([])
    setPaybillForm(blankPaybillForm())
    setEditingPaybill(null)
    setPaybillMsg(null)
    setTillNumbers([])
    setTillForm(blankTillForm())
    setEditingTill(null)
    setTillMsg(null)
  }

  function openAdd() {
    setPanelMode('add')
    setSelected(null)
    setForm(blankForm())
    setSaveMsg(null)
    resetPaymentForms()
  }

  function openEdit(biz: Business) {
    setPanelMode('edit')
    setSelected(biz)
    const copy: FormState = {}
    BUSINESS_FIELDS.forEach((f) => { copy[f.key as string] = (biz[f.key as keyof Business] as string) ?? '' })
    copy.category_id = biz.category_id ? String(biz.category_id) : ''
    setForm(copy)
    setSaveMsg(null)
    setPaybills(biz.vf_paybills ?? [])
    setPaybillForm(blankPaybillForm())
    setEditingPaybill(null)
    setPaybillMsg(null)
    setTillNumbers(biz.vf_tillnumbers ?? [])
    setTillForm(blankTillForm())
    setEditingTill(null)
    setTillMsg(null)
  }

  function closePanel() {
    setPanelMode(null)
    setSelected(null)
    setForm(blankForm())
    setSaveMsg(null)
    resetPaymentForms()
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault()
    setSaving(true)
    setSaveMsg(null)

    try {
      if (panelMode === 'add') {
        const created = await createBusiness(buildBusinessPayload(form))
        setSaveMsg({ type: 'success', text: 'Business created. You can now add paybills below.' })
        setPanelMode('edit')
        setSelected(created)
        setPaybills(created.vf_paybills ?? [])
        setTillNumbers(created.vf_tillnumbers ?? [])
      } else if (panelMode === 'edit' && selected) {
        const updated = await updateBusiness(selected.id, buildBusinessPayload(form))
        setSelected(updated)
        setPaybills(updated.vf_paybills ?? paybills)
        setTillNumbers(updated.vf_tillnumbers ?? tillNumbers)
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

  async function handlePaybillSave(e: FormEvent) {
    e.preventDefault()
    if (!selected) return

    setPaybillSaving(true)
    setPaybillMsg(null)

    try {
      if (editingPaybill) {
        const updated = await updatePaybill(editingPaybill.id, buildPaybillPayload(paybillForm))
        setPaybills((prev) => prev.map((p) => (p.id === updated.id ? updated : p)))
        setPaybillMsg({ type: 'success', text: 'Paybill updated.' })
      } else {
        const created = await createPaybill(selected.id, buildPaybillPayload(paybillForm))
        setPaybills((prev) => [created, ...prev])
        setPaybillMsg({ type: 'success', text: 'Paybill added.' })
      }
      setPaybillForm(blankPaybillForm())
      setEditingPaybill(null)
      await loadBusinesses()
    } catch (err: unknown) {
      setPaybillMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Paybill operation failed',
      })
    } finally {
      setPaybillSaving(false)
    }
  }

  async function handlePaybillDelete(paybill: Paybill) {
    if (!window.confirm(`Delete paybill ${paybill.paybill}?`)) return

    setPaybillSaving(true)
    setPaybillMsg(null)

    try {
      await deletePaybill(paybill.id)
      setPaybills((prev) => prev.filter((p) => p.id !== paybill.id))
      if (editingPaybill?.id === paybill.id) {
        setEditingPaybill(null)
        setPaybillForm(blankPaybillForm())
      }
      setPaybillMsg({ type: 'success', text: 'Paybill deleted.' })
      await loadBusinesses()
    } catch (err: unknown) {
      setPaybillMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete paybill',
      })
    } finally {
      setPaybillSaving(false)
    }
  }

  async function handleTillSave(e: FormEvent) {
    e.preventDefault()
    if (!selected) return

    setTillSaving(true)
    setTillMsg(null)

    try {
      if (editingTill) {
        const updated = await updateTillNumber(editingTill.id, buildTillPayload(tillForm))
        setTillNumbers((prev) => prev.map((t) => (t.id === updated.id ? updated : t)))
        setTillMsg({ type: 'success', text: 'Till number updated.' })
      } else {
        const created = await createTillNumber(selected.id, buildTillPayload(tillForm))
        setTillNumbers((prev) => [created, ...prev])
        setTillMsg({ type: 'success', text: 'Till number added.' })
      }
      setTillForm(blankTillForm())
      setEditingTill(null)
      await loadBusinesses()
    } catch (err: unknown) {
      setTillMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Till number operation failed',
      })
    } finally {
      setTillSaving(false)
    }
  }

  async function handleTillDelete(till: TillNumber) {
    if (!window.confirm(`Delete till number ${till.till_number}?`)) return

    setTillSaving(true)
    setTillMsg(null)

    try {
      await deleteTillNumber(till.id)
      setTillNumbers((prev) => prev.filter((t) => t.id !== till.id))
      if (editingTill?.id === till.id) {
        setEditingTill(null)
        setTillForm(blankTillForm())
      }
      setTillMsg({ type: 'success', text: 'Till number deleted.' })
      await loadBusinesses()
    } catch (err: unknown) {
      setTillMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to delete till number',
      })
    } finally {
      setTillSaving(false)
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
    const paybillMatch = (b.vf_paybills ?? []).some((p) => (p.paybill ?? '').toLowerCase().includes(q))
    const categoryMatch = (b.vf_business_categories?.name ?? '').toLowerCase().includes(q)
    return (
      (b.official_business_name ?? '').toLowerCase().includes(q) ||
      (b.trading_name ?? '').toLowerCase().includes(q) ||
      paybillMatch ||
      categoryMatch
    )
  })

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Registered Businesses</h1>
          <p className="text-gray-500 text-sm mt-1">
            {businesses.length} record{businesses.length !== 1 ? 's' : ''} &mdash; click any row to view details and paybills
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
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
            {importing ? 'Importing...' : 'Import Excel'}
          </button>
          <button className="btn-primary" onClick={openAdd}>
            Add Business
          </button>
        </div>
      </div>

      {importMsg && (
        <div className={`mb-4 rounded-lg px-4 py-3 text-sm ${importMsg.type === 'success' ? 'bg-green-50 border border-green-200 text-green-700' : 'bg-red-50 border border-red-200 text-red-700'}`}>
          {importMsg.text}
        </div>
      )}

      {fetchError && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {fetchError}
        </div>
      )}

      <div className="mb-4 rounded-lg bg-blue-50 border border-blue-100 px-4 py-3 text-xs text-blue-700">
        <span className="font-semibold">Excel import:</span> Each row needs a&nbsp;
        <span className="font-mono">paybill</span> column plus business detail columns.&nbsp;
        Existing paybills update their linked business. New paybills create a business if needed.
      </div>

      <div className="mb-4">
        <input
          className="input max-w-sm"
          placeholder="Search by name or paybill..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-5 py-3.5 text-left font-semibold text-gray-600">Business Name</th>
                <th className="px-5 py-3.5 text-left font-semibold text-gray-600">Trading Name</th>
                <th className="px-5 py-3.5 text-left font-semibold text-gray-600">Paybills</th>
                <th className="px-5 py-3.5 text-left font-semibold text-gray-600">Till Numbers</th>
                <th className="px-5 py-3.5 text-left font-semibold text-gray-600">Verification</th>
                <th className="px-5 py-3.5 text-left font-semibold text-gray-600">Category</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-5 py-12 text-center text-gray-400">Loading...</td>
                </tr>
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
                    <td className="px-5 py-4 text-gray-600">{(biz.vf_paybills ?? []).length}</td>
                    <td className="px-5 py-4 text-gray-600">{(biz.vf_tillnumbers ?? []).length}</td>
                    <td className="px-5 py-4">
                      {biz.verification ? (
                        <span className="badge-green">{biz.verification}</span>
                      ) : (
                        <span className="badge-yellow">Pending</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-gray-600">{categoryLabel(biz)}</td>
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

      {confirmDelete && selected && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
          <div className="relative w-full max-w-md bg-white rounded-2xl shadow-2xl p-6">
            <h3 className="text-base font-bold text-gray-900 mb-2">Delete Business</h3>
            <p className="text-sm text-gray-600 mb-4">
              Delete <strong>{selected.official_business_name ?? selected.trading_name}</strong> and all linked paybills and till numbers?
            </p>
            <div className="flex gap-3">
              <button type="button" onClick={() => setConfirmDelete(false)} className="btn-secondary flex-1 justify-center">Cancel</button>
              <button type="button" onClick={handleDelete} disabled={deleting} className="btn-danger flex-1 justify-center">
                {deleting ? 'Deleting...' : 'Delete permanently'}
              </button>
            </div>
          </div>
        </div>
      )}

      {panelMode && (
        <div className="fixed inset-0 z-50 flex">
          <div className="flex-1 bg-black/40 backdrop-blur-sm" onClick={closePanel} />
          <div className="w-full max-w-xl bg-white shadow-2xl flex flex-col overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 border-b bg-gray-50">
              <div>
                <h2 className="text-base font-bold text-gray-900">
                  {panelMode === 'add' ? 'Add New Business' : 'Business Details'}
                </h2>
                <p className="text-xs text-gray-500 mt-0.5">
                  {panelMode === 'add' ? 'Create the business first, then add paybills' : `ID #${selected?.id}`}
                </p>
              </div>
              <button onClick={closePanel} className="text-gray-400 hover:text-gray-600 transition">✕</button>
            </div>

            <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
              <form id="biz-form" onSubmit={handleSave} className="space-y-4">
                <h3 className="text-sm font-semibold text-gray-900">Business Information</h3>
                {BUSINESS_FIELDS.map((f) => (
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
                    />
                  </div>
                ))}
                <div>
                  <label className="label">Business Category</label>
                  <select
                    className="input"
                    value={form.category_id ?? ''}
                    onChange={(e) => setForm((prev) => ({ ...prev, category_id: e.target.value }))}
                  >
                    <option value="">Other (default)</option>
                    {categories.map((category) => (
                      <option key={category.id} value={String(category.id)}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>
              </form>

              {panelMode === 'edit' && selected && (
                <>
                  <div className="border-t pt-6 space-y-4">
                    <h3 className="text-sm font-semibold text-gray-900">Paybills</h3>

                    {paybillMsg && (
                      <div className={`rounded-lg px-3 py-2 text-sm ${paybillMsg.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                        {paybillMsg.text}
                      </div>
                    )}

                    {paybills.length === 0 ? (
                      <p className="text-sm text-gray-500">No paybills linked to this business yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {paybills.map((p) => (
                          <div key={p.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                            <div>
                              <p className="font-mono font-semibold text-brand-700">{p.paybill}</p>
                              <p className="text-xs text-gray-500">
                                {[p.payment_type, p.account_number, p.send_money].filter(Boolean).join(' · ') || 'No extra details'}
                              </p>
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                className="text-xs text-brand-600 hover:underline"
                                onClick={() => {
                                  setEditingPaybill(p)
                                  setPaybillForm({
                                    paybill: p.paybill,
                                    account_number: p.account_number ?? '',
                                    payment_type: p.payment_type ?? '',
                                    send_money: p.send_money ?? '',
                                  })
                                }}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="text-xs text-red-600 hover:underline"
                                onClick={() => handlePaybillDelete(p)}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <form onSubmit={handlePaybillSave} className="space-y-3 rounded-lg bg-gray-50 border p-4">
                      <p className="text-xs font-semibold text-gray-700">
                        {editingPaybill ? `Edit paybill ${editingPaybill.paybill}` : 'Add new paybill'}
                      </p>
                      {PAYBILL_FIELDS.map((f) => (
                        <div key={f.key}>
                          <label className="label">
                            {f.label}
                            {f.required && <span className="text-red-500 ml-1">*</span>}
                          </label>
                          <input
                            className="input"
                            value={paybillForm[f.key] ?? ''}
                            onChange={(e) => setPaybillForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
                            required={f.required}
                          />
                        </div>
                      ))}
                      <div className="flex gap-2">
                        {editingPaybill && (
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => {
                              setEditingPaybill(null)
                              setPaybillForm(blankPaybillForm())
                            }}
                          >
                            Cancel edit
                          </button>
                        )}
                        <button type="submit" disabled={paybillSaving} className="btn-primary">
                          {paybillSaving ? 'Saving...' : editingPaybill ? 'Update Paybill' : 'Add Paybill'}
                        </button>
                      </div>
                    </form>
                  </div>

                  <div className="border-t pt-6 space-y-4">
                    <h3 className="text-sm font-semibold text-gray-900">Till Numbers</h3>

                    {tillMsg && (
                      <div className={`rounded-lg px-3 py-2 text-sm ${tillMsg.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                        {tillMsg.text}
                      </div>
                    )}

                    {tillNumbers.length === 0 ? (
                      <p className="text-sm text-gray-500">No till numbers linked to this business yet.</p>
                    ) : (
                      <div className="space-y-2">
                        {tillNumbers.map((t) => (
                          <div key={t.id} className="flex items-center justify-between rounded-lg border px-3 py-2 text-sm">
                            <div>
                              <p className="font-mono font-semibold text-brand-700">{t.till_number}</p>
                              <p className="text-xs text-gray-500">{t.fraud_complaints} fraud complaint{t.fraud_complaints !== 1 ? 's' : ''}</p>
                            </div>
                            <div className="flex gap-2">
                              <button
                                type="button"
                                className="text-xs text-brand-600 hover:underline"
                                onClick={() => {
                                  setEditingTill(t)
                                  setTillForm({
                                    till_number: t.till_number,
                                    fraud_complaints: String(t.fraud_complaints),
                                  })
                                }}
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                className="text-xs text-red-600 hover:underline"
                                onClick={() => handleTillDelete(t)}
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    <form onSubmit={handleTillSave} className="space-y-3 rounded-lg bg-gray-50 border p-4">
                      <p className="text-xs font-semibold text-gray-700">
                        {editingTill ? `Edit till ${editingTill.till_number}` : 'Add new till number'}
                      </p>
                      {TILL_FIELDS.map((f) => (
                        <div key={f.key}>
                          <label className="label">
                            {f.label}
                            {f.required && <span className="text-red-500 ml-1">*</span>}
                          </label>
                          <input
                            className="input"
                            type={f.key === 'fraud_complaints' ? 'number' : 'text'}
                            min={f.key === 'fraud_complaints' ? 0 : undefined}
                            value={tillForm[f.key] ?? ''}
                            onChange={(e) => setTillForm((prev) => ({ ...prev, [f.key]: e.target.value }))}
                            required={f.required}
                          />
                        </div>
                      ))}
                      <div className="flex gap-2">
                        {editingTill && (
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={() => {
                              setEditingTill(null)
                              setTillForm(blankTillForm())
                            }}
                          >
                            Cancel edit
                          </button>
                        )}
                        <button type="submit" disabled={tillSaving} className="btn-primary">
                          {tillSaving ? 'Saving...' : editingTill ? 'Update Till' : 'Add Till Number'}
                        </button>
                      </div>
                    </form>
                  </div>
                </>
              )}
            </div>

            <div className="px-6 py-4 border-t bg-gray-50">
              {saveMsg && (
                <div className={`mb-3 rounded-lg px-3 py-2 text-sm ${saveMsg.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                  {saveMsg.text}
                </div>
              )}

              {panelMode === 'edit' && (
                <div className="mb-3">
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="text-sm font-medium text-red-600 hover:text-red-700"
                  >
                    Delete this business
                  </button>
                </div>
              )}

              <div className="flex gap-3">
                <button type="button" onClick={closePanel} className="btn-secondary flex-1 justify-center">Cancel</button>
                <button type="submit" form="biz-form" disabled={saving} className="btn-primary flex-1 justify-center">
                  {saving ? 'Saving...' : panelMode === 'add' ? 'Create Business' : 'Save Business'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
