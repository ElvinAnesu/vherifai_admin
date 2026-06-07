import { useEffect, useState, FormEvent } from 'react'
import {
  fetchCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  BusinessCategory,
} from '../lib/api'
import Pagination from '../components/Pagination'

const PAGE_SIZE = 10

export default function CategoriesPage() {
  const [categories, setCategories] = useState<BusinessCategory[]>([])
  const [loading, setLoading] = useState(true)
  const [fetchError, setFetchError] = useState<string | null>(null)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)

  const [newName, setNewName] = useState('')
  const [creating, setCreating] = useState(false)
  const [createMsg, setCreateMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  const [editingId, setEditingId] = useState<number | null>(null)
  const [editName, setEditName] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    loadCategories()
  }, [])

  useEffect(() => { setPage(1) }, [search])

  async function loadCategories() {
    setLoading(true)
    setFetchError(null)
    try {
      const data = await fetchCategories()
      setCategories(data)
    } catch (err: unknown) {
      setFetchError(err instanceof Error ? err.message : 'Failed to load categories')
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate(e: FormEvent) {
    e.preventDefault()
    setCreating(true)
    setCreateMsg(null)

    try {
      await createCategory(newName.trim())
      setNewName('')
      setCreateMsg({ type: 'success', text: 'Category created successfully.' })
      await loadCategories()
    } catch (err: unknown) {
      setCreateMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to create category',
      })
    } finally {
      setCreating(false)
    }
  }

  function startEdit(category: BusinessCategory) {
    setEditingId(category.id)
    setEditName(category.name)
  }

  function cancelEdit() {
    setEditingId(null)
    setEditName('')
  }

  async function handleUpdate(categoryId: number) {
    setSaving(true)
    try {
      await updateCategory(categoryId, editName.trim())
      setEditingId(null)
      setEditName('')
      await loadCategories()
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to update category')
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(category: BusinessCategory) {
    if (!window.confirm(`Delete category "${category.name}"?`)) return

    try {
      await deleteCategory(category.id)
      if (editingId === category.id) cancelEdit()
      await loadCategories()
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to delete category')
    }
  }

  const filtered = categories.filter((c) =>
    c.name.toLowerCase().includes(search.toLowerCase()),
  )

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)

  return (
    <div className="p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Business Categories</h1>
          <p className="text-gray-500 text-sm mt-1">
            {categories.length} categor{categories.length !== 1 ? 'ies' : 'y'} available for businesses
          </p>
        </div>
      </div>

      {fetchError && (
        <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {fetchError}
        </div>
      )}

      <div className="card p-6 mb-6">
        <h2 className="text-sm font-semibold text-gray-900 mb-3">Add Category</h2>
        <form onSubmit={handleCreate} className="flex flex-wrap gap-3 items-end">
          <div className="flex-1 min-w-[200px]">
            <label className="label">Category Name</label>
            <input
              className="input"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Retail"
              required
            />
          </div>
          <button type="submit" disabled={creating} className="btn-primary">
            {creating ? 'Adding...' : 'Add Category'}
          </button>
        </form>
        {createMsg && (
          <p className={`mt-3 text-sm ${createMsg.type === 'success' ? 'text-green-700' : 'text-red-700'}`}>
            {createMsg.text}
          </p>
        )}
      </div>

      <div className="mb-4">
        <input
          className="input max-w-sm"
          placeholder="Search categories..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-5 py-3.5 text-left font-semibold text-gray-600">Name</th>
                <th className="px-5 py-3.5 text-left font-semibold text-gray-600">Created</th>
                <th className="px-5 py-3.5 text-right font-semibold text-gray-600">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={3} className="px-5 py-12 text-center text-gray-400">Loading...</td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-5 py-12 text-center text-gray-400">
                    {search ? 'No categories match your search.' : 'No categories found.'}
                  </td>
                </tr>
              ) : (
                paginated.map((category) => (
                  <tr key={category.id}>
                    <td className="px-5 py-4">
                      {editingId === category.id ? (
                        <input
                          className="input"
                          value={editName}
                          onChange={(e) => setEditName(e.target.value)}
                        />
                      ) : (
                        <span className="font-medium text-gray-900">{category.name}</span>
                      )}
                    </td>
                    <td className="px-5 py-4 text-gray-500">
                      {new Date(category.created_at).toLocaleDateString('en-KE', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                      })}
                    </td>
                    <td className="px-5 py-4 text-right">
                      {editingId === category.id ? (
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            className="btn-secondary"
                            onClick={cancelEdit}
                            disabled={saving}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            className="btn-primary"
                            onClick={() => handleUpdate(category.id)}
                            disabled={saving || !editName.trim()}
                          >
                            {saving ? 'Saving...' : 'Save'}
                          </button>
                        </div>
                      ) : (
                        <div className="flex justify-end gap-3">
                          <button
                            type="button"
                            className="text-sm text-brand-600 hover:underline"
                            onClick={() => startEdit(category)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="text-sm text-red-600 hover:underline"
                            onClick={() => handleDelete(category)}
                          >
                            Delete
                          </button>
                        </div>
                      )}
                    </td>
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
    </div>
  )
}
