import { AuditResult } from '@/types'
import { CheckCircle, AlertTriangle } from 'lucide-react'

interface Props {
  results: AuditResult[]
}

interface VendorRow {
  carrier: string
  invoiceCount: number
  lineCount: number
  totalCharged: number
  totalExpected: number
  netDiff: number
  varPct: number
  flaggedLines: number
}

function fmt(n: number): string {
  return n.toLocaleString('en-HK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

export default function VendorSummary({ results }: Props) {
  const vendorMap = new Map<string, VendorRow>()

  for (const r of results) {
    const key = r.carrier || 'Unknown'
    const existing = vendorMap.get(key)
    const lineCount = r.lines.length
    const flaggedLines = r.lines.filter((l) => l.flagged || l.no_rate).length

    if (existing) {
      existing.invoiceCount += 1
      existing.lineCount += lineCount
      existing.totalCharged += r.total_charged
      existing.totalExpected += r.total_expected
      existing.netDiff += r.net_diff
      existing.flaggedLines += flaggedLines
      existing.varPct =
        existing.totalExpected !== 0
          ? (existing.netDiff / existing.totalExpected) * 100
          : 0
    } else {
      const netDiff = r.total_charged - r.total_expected
      const varPct = r.total_expected !== 0 ? (netDiff / r.total_expected) * 100 : 0
      vendorMap.set(key, {
        carrier: key,
        invoiceCount: 1,
        lineCount,
        totalCharged: r.total_charged,
        totalExpected: r.total_expected,
        netDiff,
        varPct,
        flaggedLines,
      })
    }
  }

  const rows = Array.from(vendorMap.values()).sort((a, b) =>
    Math.abs(b.netDiff) - Math.abs(a.netDiff)
  )

  if (rows.length === 0) {
    return null
  }

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200">
        <h2 className="text-base font-semibold text-gray-900">Vendor Summary</h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              <th className="px-6 py-3">Carrier</th>
              <th className="px-6 py-3 text-right">Invoices</th>
              <th className="px-6 py-3 text-right">Lines</th>
              <th className="px-6 py-3 text-right">Total Charged</th>
              <th className="px-6 py-3 text-right">Total Expected</th>
              <th className="px-6 py-3 text-right">Net Diff</th>
              <th className="px-6 py-3 text-right">Variance %</th>
              <th className="px-6 py-3 text-right">Flagged</th>
              <th className="px-6 py-3 text-center">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {rows.map((row) => {
              const hasIssues = row.flaggedLines > 0 || Math.abs(row.varPct) > 5
              return (
                <tr key={row.carrier} className="hover:bg-gray-50">
                  <td className="px-6 py-4 font-medium text-gray-900">{row.carrier}</td>
                  <td className="px-6 py-4 text-right text-gray-600">{row.invoiceCount}</td>
                  <td className="px-6 py-4 text-right text-gray-600">{row.lineCount}</td>
                  <td className="px-6 py-4 text-right text-gray-700">{fmt(row.totalCharged)}</td>
                  <td className="px-6 py-4 text-right text-gray-700">{fmt(row.totalExpected)}</td>
                  <td className={`px-6 py-4 text-right font-medium ${row.netDiff >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                    {fmt(row.netDiff)}
                  </td>
                  <td className={`px-6 py-4 text-right font-medium ${Math.abs(row.varPct) > 5 ? 'text-amber-600' : 'text-gray-600'}`}>
                    {row.varPct.toFixed(1)}%
                  </td>
                  <td className="px-6 py-4 text-right">
                    {row.flaggedLines > 0 ? (
                      <span className="text-amber-600 font-medium">{row.flaggedLines}</span>
                    ) : (
                      <span className="text-gray-400">0</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center">
                    {hasIssues ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-medium">
                        <AlertTriangle className="w-3 h-3" />
                        Review
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                        <CheckCircle className="w-3 h-3" />
                        OK
                      </span>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
