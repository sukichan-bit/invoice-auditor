'use client'

import { useState, useRef } from 'react'
import { SavedRateCard } from '@/types'
import { Trash2, Upload, FileText, Package } from 'lucide-react'

interface Props {
  initialRateCards: SavedRateCard[]
}

export default function RateCardLibrary({ initialRateCards }: Props) {
  const [rateCards, setRateCards] = useState<SavedRateCard[]>(initialRateCards)
  const [name, setName] = useState('')
  const [carrier, setCarrier] = useState('')
  const [file, setFile] = useState<File | null>(null)
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  function fmtDate(d: string): string {
    return new Date(d).toLocaleDateString('en-HK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (!file) {
      setError('Please select a file.')
      return
    }

    setUploading(true)
    try {
      const formData = new FormData()
      formData.append('name', name)
      formData.append('carrier', carrier)
      formData.append('file', file)

      const res = await fetch('/api/rate-cards', {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error ?? 'Upload failed')
        return
      }

      setRateCards((prev) => [data, ...prev])
      setName('')
      setCarrier('')
      setFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
    } catch {
      setError('An unexpected error occurred')
    } finally {
      setUploading(false)
    }
  }

  async function handleDelete(id: string) {
    setDeletingId(id)
    try {
      const res = await fetch(`/api/rate-cards/${id}`, { method: 'DELETE' })
      if (res.ok) {
        setRateCards((prev) => prev.filter((rc) => rc.id !== id))
      }
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="space-y-6">
      {/* Upload Form */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Upload Rate Card</h2>
        <form onSubmit={handleUpload} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                placeholder="e.g. DHL Q1 2025"
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Carrier</label>
              <input
                type="text"
                value={carrier}
                onChange={(e) => setCarrier(e.target.value)}
                required
                placeholder="e.g. DHL"
                className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">File</label>
            <div
              className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center cursor-pointer hover:border-blue-400 transition-colors"
              onClick={() => fileInputRef.current?.click()}
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault()
                const f = e.dataTransfer.files[0]
                if (f) setFile(f)
              }}
            >
              {file ? (
                <div className="flex items-center justify-center gap-2">
                  <FileText className="w-5 h-5 text-blue-500" />
                  <span className="text-sm text-gray-700">{file.name}</span>
                  <span className="text-xs text-gray-400">({(file.size / 1024).toFixed(1)} KB)</span>
                </div>
              ) : (
                <>
                  <Upload className="w-6 h-6 text-gray-400 mx-auto mb-2" />
                  <p className="text-sm text-gray-600">Drop file here or click to browse</p>
                  <p className="text-xs text-gray-400 mt-1">CSV, Excel (.xlsx/.xls), or PDF</p>
                </>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,.xlsx,.xls,.pdf"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0]
                  if (f) setFile(f)
                }}
              />
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={uploading}
            className="bg-blue-600 text-white px-6 py-2.5 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
          >
            {uploading ? (
              <>
                <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                Uploading...
              </>
            ) : (
              <>
                <Upload className="w-4 h-4" />
                Upload Rate Card
              </>
            )}
          </button>
        </form>
      </div>

      {/* Rate Cards List */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-200">
          <h2 className="text-base font-semibold text-gray-900">
            Saved Rate Cards ({rateCards.length})
          </h2>
        </div>

        {rateCards.length === 0 ? (
          <div className="px-6 py-12 text-center text-gray-500">
            <Package className="w-8 h-8 text-gray-300 mx-auto mb-3" />
            No rate cards uploaded yet.
          </div>
        ) : (
          <div className="divide-y divide-gray-200">
            {rateCards.map((rc) => (
              <div
                key={rc.id}
                className="px-6 py-4 flex items-center justify-between hover:bg-gray-50"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-3">
                    <div>
                      <p className="text-sm font-medium text-gray-900">{rc.name}</p>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-xs text-gray-500">{rc.carrier}</span>
                        <span className="text-xs text-gray-400">&middot;</span>
                        <span className="text-xs text-gray-500">
                          {(rc.entries ?? []).length} entries
                        </span>
                        {rc.file_name && (
                          <>
                            <span className="text-xs text-gray-400">&middot;</span>
                            <span className="text-xs text-gray-400">{rc.file_name}</span>
                          </>
                        )}
                        <span className="text-xs text-gray-400">&middot;</span>
                        <span className="text-xs text-gray-400">{fmtDate(rc.created_at)}</span>
                      </div>
                    </div>
                  </div>
                </div>
                <button
                  onClick={() => handleDelete(rc.id)}
                  disabled={deletingId === rc.id}
                  className="ml-4 p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
                  title="Delete rate card"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
