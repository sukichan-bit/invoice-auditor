'use client'

import { SavedAudit, AuditResult, LineResult } from '@/types'
import VendorSummary from './VendorSummary'
import InvoiceDetailTable from './InvoiceDetailTable'
import FlaggedLines from './FlaggedLines'
import { FileText, AlertTriangle, CheckCircle, TrendingUp, Download } from 'lucide-react'

interface Props {
  audit: SavedAudit
}

function fmt(n: number | null | undefined): string {
  if (n == null) return '—'
  return n.toLocaleString('en-HK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function buildCsv(results: AuditResult[]): string {
  const headers = [
    'Carrier',
    'Invoice #',
    'Invoice Date',
    'Country',
    'Service',
    'Weight Band',
    'Qty',
    'Unit',
    'Charged',
    'Expected',
    'Diff',
    'Variance %',
    'Flagged',
    'No Rate',
    'Match Method',
  ]

  const rows: string[][] = []
  for (const result of results) {
    for (const line of result.lines) {
      rows.push([
        result.carrier,
        result.invoice_number,
        result.invoice_date,
        line.country,
        line.service,
        line.weight_band,
        String(line.qty),
        line.unit,
        String(line.charged),
        line.expected != null ? String(line.expected) : '',
        line.diff != null ? String(line.diff) : '',
        line.var_pct != null ? line.var_pct.toFixed(2) : '',
        line.flagged ? 'Yes' : 'No',
        line.no_rate ? 'Yes' : 'No',
        line.match_method ?? '',
      ])
    }
  }

  const escape = (v: string) => {
    if (v.includes(',') || v.includes('"') || v.includes('\n')) {
      return `"${v.replace(/"/g, '""')}"`
    }
    return v
  }

  const csvLines = [
    headers.map(escape).join(','),
    ...rows.map((r) => r.map(escape).join(',')),
  ]

  return csvLines.join('\n')
}

export default function AuditReport({ audit }: Props) {
  const results = audit.results ?? []

  const invoicesProcessed = results.length
  const matchedCount = results.filter((r) => r.lines.some((l) => !l.no_rate)).length
  const totalFlagged = results.reduce((s, r) => s + r.flagged_count, 0)
  const totalCharged = audit.total_charged ?? 0
  const totalExpected = audit.total_expected ?? 0
  const netDiff = audit.net_diff ?? 0

  function handleExportCsv() {
    const csv = buildCsv(results)
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${audit.name.replace(/\s+/g, '_')}_audit.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      {/* Summary stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <div className="bg-white rounded-xl shadow-sm p-4">
          <div className="flex items-center gap-2 mb-2">
            <FileText className="w-4 h-4 text-blue-500" />
            <p className="text-xs text-gray-500">Invoices</p>
          </div>
          <p className="text-xl font-bold text-gray-900">{invoicesProcessed}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-4">
          <div className="flex items-center gap-2 mb-2">
            <CheckCircle className="w-4 h-4 text-green-500" />
            <p className="text-xs text-gray-500">Matched</p>
          </div>
          <p className="text-xl font-bold text-gray-900">{matchedCount}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-4">
          <div className="flex items-center gap-2 mb-2">
            <AlertTriangle className="w-4 h-4 text-amber-500" />
            <p className="text-xs text-gray-500">Flagged Lines</p>
          </div>
          <p className="text-xl font-bold text-gray-900">{totalFlagged}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-xs text-gray-500 mb-2">Total Charged</p>
          <p className="text-xl font-bold text-gray-900">{fmt(totalCharged)}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-4">
          <p className="text-xs text-gray-500 mb-2">Total Expected</p>
          <p className="text-xl font-bold text-gray-900">{fmt(totalExpected)}</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm p-4">
          <div className="flex items-center gap-2 mb-2">
            <TrendingUp className={`w-4 h-4 ${netDiff >= 0 ? 'text-red-500' : 'text-green-500'}`} />
            <p className="text-xs text-gray-500">Net Diff</p>
          </div>
          <p className={`text-xl font-bold ${netDiff >= 0 ? 'text-red-600' : 'text-green-600'}`}>
            {fmt(netDiff)}
          </p>
        </div>
      </div>

      {/* CSV Export */}
      <div className="flex justify-end">
        <button
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors shadow-sm"
        >
          <Download className="w-4 h-4" />
          Export CSV
        </button>
      </div>

      {/* Vendor Summary */}
      <VendorSummary results={results} />

      {/* Invoice Detail */}
      <InvoiceDetailTable results={results} />

      {/* Flagged Lines */}
      <FlaggedLines results={results} />
    </div>
  )
}
