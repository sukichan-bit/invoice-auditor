'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { SavedRateCard } from '@/types'
import { Upload, FileText, X, Loader2 } from 'lucide-react'

interface Props {
  rateCards: SavedRateCard[]
}

export default function AuditForm({ rateCards }: Props) {
  const router = useRouter()
  const today = new Date().toISOString().slice(0, 10)
  const [auditName, setAuditName] = useState(`Audit ${today}`)
  const [selectedRateCardIds, setSelectedRateCardIds] = useState<string[]>([])
  const [invoiceFiles, setInvoiceFiles] = useState<File[]>([])
  const [rateCardFiles, setRateCardFiles] = useState<File[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const invoiceInputRef = useRef<HTMLInputElement>(null)
  const rateCardInputRef = useRef<HTMLInputElement>(null)

  function toggleRateCard(id: string) {
    setSelectedRateCardIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }

  function removeInvoiceFile(idx: number) {
    setInvoiceFiles((prev) => prev.filter((_, i) => i !== idx))
  }

  function removeRateCardFile(idx: number) {
    setRateCardFiles((prev) => prev.filter((_, i) => i !== idx))
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)

    if (invoiceFiles.length === 0) {
      setError('Please upload at least one invoice PDF.')
      return
    }

    setLoading(true)

    try {
      const formData = new FormData()
      formData.append('auditName', auditName)
      selectedRateCardIds.forEach((id) => formData.append('rateCardIds[]', id))
      invoiceFiles.forEach((f) => formData.append('invoiceFiles[]', f))
      rateCardFiles.forEach((f) => formData.append('rateCardFiles[]', f))

      const res = await fetch('/api/audit', {
        method: 'POST',
        body: formData,
      })

      const data = await res.json()

      if (!res.ok) {
        setError(data.error ?? 'Audit failed')
        return
      }

      router.push(`/audit/${data.id}`)
    } catch (err) {
      setError('An unexpected error occurred')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Audit Name */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Audit Name</h2>
        <input
          type="text"
          value={auditName}
          onChange={(e) => setAuditName(e.target.value)}
          className="w-full border border-gray-300 rounded-lg px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          placeholder="Audit name"
          required
        />
      </div>

      {/* Invoice PDFs */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Invoice PDFs</h2>
        <div
          className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center cursor-pointer hover:border-blue-400 transition-colors"
          onClick={() => invoiceInputRef.current?.click()}
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault()
            const files = Array.from(e.dataTransfer.files).filter(
              (f) => f.type === 'application/pdf'
            )
            setInvoiceFiles((prev) => [...prev, ...files])
          }}
        >
          <Upload className="w-8 h-8 text-gray-400 mx-auto mb-3" />
          <p className="text-sm text-gray-600">Drop invoice PDFs here or click to browse</p>
          <p className="text-xs text-gray-400 mt-1">Multiple files supported</p>
          <input
            ref={invoiceInputRef}
            type="file"
            multiple
            accept=".pdf"
            className="hidden"
            onChange={(e) => {
              const files = Array.from(e.target.files ?? [])
              setInvoiceFiles((prev) => [...prev, ...files])
            }}
          />
        </div>

        {invoiceFiles.length > 0 && (
          <ul className="mt-4 space-y-2">
            {invoiceFiles.map((f, idx) => (
              <li
                key={idx}
                className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <FileText className="w-4 h-4 text-blue-500 shrink-0" />
                  <span className="text-sm text-gray-700 truncate">{f.name}</span>
                  <span className="text-xs text-gray-400 shrink-0">
                    ({(f.size / 1024).toFixed(1)} KB)
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => removeInvoiceFile(idx)}
                  className="text-gray-400 hover:text-red-500 transition-colors ml-2 shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Rate Cards */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        <h2 className="text-base font-semibold text-gray-900 mb-4">Rate Cards</h2>

        {rateCards.length > 0 && (
          <div className="mb-4">
            <p className="text-sm text-gray-600 mb-3">Select saved rate cards:</p>
            <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-3">
              {rateCards.map((rc) => (
                <label
                  key={rc.id}
                  className="flex items-center gap-3 cursor-pointer hover:bg-gray-50 rounded px-2 py-1.5"
                >
                  <input
                    type="checkbox"
                    checked={selectedRateCardIds.includes(rc.id)}
                    onChange={() => toggleRateCard(rc.id)}
                    className="w-4 h-4 text-blue-600 rounded border-gray-300 focus:ring-blue-500"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900 truncate">{rc.name}</p>
                    <p className="text-xs text-gray-500">
                      {rc.carrier} &middot; {(rc.entries ?? []).length} entries
                    </p>
                  </div>
                </label>
              ))}
            </div>
          </div>
        )}

        <div>
          <p className="text-sm text-gray-600 mb-3">Or upload new rate card files (CSV/Excel/PDF):</p>
          <div
            className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center cursor-pointer hover:border-blue-400 transition-colors"
            onClick={() => rateCardInputRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              const files = Array.from(e.dataTransfer.files)
              setRateCardFiles((prev) => [...prev, ...files])
            }}
          >
            <Upload className="w-6 h-6 text-gray-400 mx-auto mb-2" />
            <p className="text-sm text-gray-600">Drop rate card files here or click to browse</p>
            <p className="text-xs text-gray-400 mt-1">CSV, Excel, or PDF</p>
            <input
              ref={rateCardInputRef}
              type="file"
              multiple
              accept=".csv,.xlsx,.xls,.pdf"
              className="hidden"
              onChange={(e) => {
                const files = Array.from(e.target.files ?? [])
                setRateCardFiles((prev) => [...prev, ...files])
              }}
            />
          </div>

          {rateCardFiles.length > 0 && (
            <ul className="mt-3 space-y-2">
              {rateCardFiles.map((f, idx) => (
                <li
                  key={idx}
                  className="flex items-center justify-between bg-gray-50 rounded-lg px-4 py-2"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <FileText className="w-4 h-4 text-green-500 shrink-0" />
                    <span className="text-sm text-gray-700 truncate">{f.name}</span>
                    <span className="text-xs text-gray-400 shrink-0">
                      ({(f.size / 1024).toFixed(1)} KB)
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeRateCardFile(idx)}
                    className="text-gray-400 hover:text-red-500 transition-colors ml-2 shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 rounded-lg px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full bg-blue-600 text-white py-3 px-6 rounded-xl font-medium text-sm hover:bg-blue-700 disabled:opacity-60 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
      >
        {loading ? (
          <>
            <Loader2 className="w-4 h-4 animate-spin" />
            Processing invoices... this may take a moment
          </>
        ) : (
          'Run Audit'
        )}
      </button>
    </form>
  )
}
