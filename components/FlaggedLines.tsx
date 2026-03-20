import { AuditResult, LineResult } from '@/types'
import { AlertTriangle, Info } from 'lucide-react'

interface Props {
  results: AuditResult[]
}

interface FlaggedRow extends LineResult {
  carrier: string
  invoice_number: string
}

function fmt(n: number | undefined | null): string {
  if (n == null) return '—'
  return n.toLocaleString('en-HK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
}

function IssueBadge({ line }: { line: FlaggedRow }) {
  if (line.no_rate) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-1 bg-gray-100 text-gray-600 rounded-full text-xs font-medium">
        <Info className="w-3 h-3" />
        No Rate Found
      </span>
    )
  }
  const varPct = line.var_pct ?? 0
  if (varPct > 0) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium">
        <AlertTriangle className="w-3 h-3" />
        Overcharged
      </span>
    )
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 rounded-full text-xs font-medium">
      <AlertTriangle className="w-3 h-3" />
      Undercharged
    </span>
  )
}

export default function FlaggedLines({ results }: Props) {
  const flaggedRows: FlaggedRow[] = []

  for (const result of results) {
    for (const line of result.lines) {
      if (line.flagged || line.no_rate) {
        flaggedRows.push({
          ...line,
          carrier: result.carrier,
          invoice_number: result.invoice_number,
        })
      }
    }
  }

  // Sort by absolute variance descending (no_rate lines go to top)
  flaggedRows.sort((a, b) => {
    if (a.no_rate && !b.no_rate) return -1
    if (!a.no_rate && b.no_rate) return 1
    return Math.abs(b.var_pct ?? 0) - Math.abs(a.var_pct ?? 0)
  })

  if (flaggedRows.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm p-8 text-center">
        <div className="inline-flex items-center gap-2 px-4 py-2 bg-green-100 text-green-700 rounded-full text-sm font-medium">
          All lines match rate cards within tolerance
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden">
      <div className="px-6 py-4 border-b border-gray-200 flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 text-amber-500" />
        <h2 className="text-base font-semibold text-gray-900">
          Flagged Lines ({flaggedRows.length})
        </h2>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
              <th className="px-6 py-3">Carrier</th>
              <th className="px-6 py-3">Invoice #</th>
              <th className="px-6 py-3">Country</th>
              <th className="px-6 py-3">Service</th>
              <th className="px-6 py-3 text-right">Charged</th>
              <th className="px-6 py-3 text-right">Expected</th>
              <th className="px-6 py-3 text-right">Diff</th>
              <th className="px-6 py-3 text-right">Variance</th>
              <th className="px-6 py-3 text-center">Issue</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {flaggedRows.map((row, idx) => (
              <tr key={idx} className="hover:bg-amber-50/50">
                <td className="px-6 py-3 font-medium text-gray-900">{row.carrier}</td>
                <td className="px-6 py-3 text-gray-600">{row.invoice_number}</td>
                <td className="px-6 py-3 text-gray-600">{row.country}</td>
                <td className="px-6 py-3 text-gray-700 max-w-[200px] truncate">{row.service}</td>
                <td className="px-6 py-3 text-right text-gray-700">{fmt(row.charged)}</td>
                <td className="px-6 py-3 text-right text-gray-700">
                  {row.expected != null ? fmt(row.expected) : '—'}
                </td>
                <td className={`px-6 py-3 text-right font-medium ${(row.diff ?? 0) >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {row.diff != null ? fmt(row.diff) : '—'}
                </td>
                <td className={`px-6 py-3 text-right font-medium ${Math.abs(row.var_pct ?? 0) > 5 ? 'text-amber-600' : 'text-gray-600'}`}>
                  {row.var_pct != null ? `${row.var_pct.toFixed(1)}%` : '—'}
                </td>
                <td className="px-6 py-3 text-center">
                  <IssueBadge line={row} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
