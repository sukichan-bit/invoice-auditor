'use client'

import { useState } from 'react'
import { AuditResult, LineResult } from '@/types'
import { ChevronDown, ChevronRight, AlertTriangle } from 'lucide-react'

interface Props {
  results: AuditResult[]
}

function fmt(n: number | undefined | null): string {
  if (n == null) return '—'
  return n.toLocaleString('en-HK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function VarianceBadge({ varPct, noRate }: { varPct?: number; noRate: boolean }) {
  if (noRate) {
    return (
      <span className="inline-flex px-2 py-0.5 bg-gray-100 text-gray-600 rounded-full text-xs font-medium">
        No Rate
      </span>
    )
  }
  if (varPct == null) return null
  const abs = Math.abs(varPct)
  if (abs <= 5) {
    return (
      <span className="inline-flex px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-medium">
        {varPct.toFixed(1)}%
      </span>
    )
  }
  return (
    <span className="inline-flex px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-xs font-medium">
      {varPct.toFixed(1)}%
    </span>
  )
}

function InvoiceRow({ result }: { result: AuditResult }) {
  const [expanded, setExpanded] = useState(false)

  // Lines are already sorted by country from matcher
  const lines = result.lines

  return (
    <>
      <tr
        className="hover:bg-gray-50 cursor-pointer"
        onClick={() => setExpanded(!expanded)}
      >
        <td className="px-6 py-4">
          <div className="flex items-center gap-2">
            {expanded ? (
              <ChevronDown className="w-4 h-4 text-gray-400" />
            ) : (
              <ChevronRight className="w-4 h-4 text-gray-400" />
            )}
            <span className="font-medium text-gray-900">{result.invoice_number}</span>
          </div>
        </td>
        <td className="px-6 py-4 text-gray-600">{result.carrier}</td>
        <td className="px-6 py-4 text-gray-600">{result.invoice_date}</td>
        <td className="px-6 py-4 text-right text-gray-700">{fmt(result.total_charged)}</td>
        <td className="px-6 py-4 text-right text-gray-700">{fmt(result.total_expected)}</td>
        <td className={`px-6 py-4 text-right font-medium ${result.net_diff >= 0 ? 'text-red-600' : 'text-green-600'}`}>
          {fmt(result.net_diff)}
        </td>
        <td className="px-6 py-4 text-center">
          {result.flagged_count > 0 ? (
            <span className="inline-flex items-center gap-1 px-2 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-medium">
              <AlertTriangle className="w-3 h-3" />
              {result.flagged_count}
            </span>
          ) : (
            <span className="inline-flex px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
              OK
            </span>
          )}
        </td>
      </tr>

      {expanded && (
        <tr>
          <td colSpan={7} className="bg-gray-50 px-0 py-0">
            <div className="px-8 py-4">
              <table className="w-full text-xs">
                <thead>
                  <tr className="text-left text-gray-500 uppercase tracking-wider">
                    <th className="pb-2 pr-4">Country</th>
                    <th className="pb-2 pr-4">Service</th>
                    <th className="pb-2 pr-4">Weight Band</th>
                    <th className="pb-2 pr-4 text-right">Qty</th>
                    <th className="pb-2 pr-4 text-right">Rate Card Rate</th>
                    <th className="pb-2 pr-4 text-right">Charged</th>
                    <th className="pb-2 pr-4 text-right">Expected</th>
                    <th className="pb-2 pr-4 text-right">Diff</th>
                    <th className="pb-2 text-center">Variance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {lines.map((line, idx) => (
                    <tr
                      key={idx}
                      className={`${line.flagged || line.no_rate ? 'bg-amber-50' : ''}`}
                    >
                      <td className="py-2 pr-4 text-gray-700">{line.country}</td>
                      <td className="py-2 pr-4 text-gray-700 max-w-[200px] truncate">{line.service}</td>
                      <td className="py-2 pr-4 text-gray-600">{line.weight_band}</td>
                      <td className="py-2 pr-4 text-right text-gray-600">{line.qty}</td>
                      <td className="py-2 pr-4 text-right text-gray-600">
                        {line.matched_rate != null ? fmt(line.matched_rate) : '—'}
                      </td>
                      <td className="py-2 pr-4 text-right text-gray-700">{fmt(line.charged)}</td>
                      <td className="py-2 pr-4 text-right text-gray-700">
                        {line.expected != null ? fmt(line.expected) : '—'}
                      </td>
                      <td className={`py-2 pr-4 text-right font-medium ${(line.diff ?? 0) >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                        {line.diff != null ? fmt(line.diff) : '—'}
                      </td>
                      <td className="py-2 text-center">
                        <VarianceBadge varPct={line.var_pct} noRate={line.no_rate} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </td>
        </tr>
      )}
    </>
  )
}

export default function InvoiceDetailTable({ results }: Props) {
  if (results.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-8 text-center text-gray-500">
        No invoice data available.
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200">
        <h2 className="text-base font-semibold text-gray-900">Invoice Detail</h2>
        <p className="text-xs text-gray-500 mt-1">Click a row to expand line items</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              <th className="px-6 py-3">Invoice #</th>
              <th className="px-6 py-3">Carrier</th>
              <th className="px-6 py-3">Date</th>
              <th className="px-6 py-3 text-right">Charged</th>
              <th className="px-6 py-3 text-right">Expected</th>
              <th className="px-6 py-3 text-right">Net Diff</th>
              <th className="px-6 py-3 text-center">Flagged</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {results.map((result, idx) => (
              <InvoiceRow key={idx} result={result} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
