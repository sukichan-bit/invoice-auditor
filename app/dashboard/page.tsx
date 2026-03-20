import { createClient } from '@/lib/supabase-server'
import Sidebar from '@/components/Sidebar'
import Link from 'next/link'
import { FileText, AlertTriangle, TrendingUp } from 'lucide-react'

export default async function DashboardPage() {
  const supabase = await createClient()

  const { data: audits } = await supabase
    .from('audits')
    .select(
      'id, name, invoice_count, total_charged, total_expected, net_diff, flagged_count, created_at'
    )
    .order('created_at', { ascending: false })
    .limit(10)

  const allAudits = audits ?? []

  const totalAudits = allAudits.length
  const totalFlagged = allAudits.reduce((s, a) => s + (a.flagged_count ?? 0), 0)
  const netOvercharge = allAudits.reduce((s, a) => s + (a.net_diff ?? 0), 0)

  function fmt(n: number | null | undefined): string {
    if (n == null) return '—'
    return n.toLocaleString('en-HK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  }

  function fmtDate(d: string): string {
    return new Date(d).toLocaleDateString('en-HK', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    })
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 overflow-auto p-8">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">Dashboard</h1>

          {/* Stat cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-white rounded-xl shadow-sm p-6 flex items-center gap-4">
              <div className="bg-blue-100 p-3 rounded-lg">
                <FileText className="w-6 h-6 text-blue-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Audits</p>
                <p className="text-2xl font-bold text-gray-900">{totalAudits}</p>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6 flex items-center gap-4">
              <div className="bg-amber-100 p-3 rounded-lg">
                <AlertTriangle className="w-6 h-6 text-amber-600" />
              </div>
              <div>
                <p className="text-sm text-gray-500">Total Flagged Lines</p>
                <p className="text-2xl font-bold text-gray-900">{totalFlagged}</p>
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm p-6 flex items-center gap-4">
              <div className={`p-3 rounded-lg ${netOvercharge >= 0 ? 'bg-red-100' : 'bg-green-100'}`}>
                <TrendingUp className={`w-6 h-6 ${netOvercharge >= 0 ? 'text-red-600' : 'text-green-600'}`} />
              </div>
              <div>
                <p className="text-sm text-gray-500">Net Overcharge</p>
                <p className={`text-2xl font-bold ${netOvercharge >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                  {fmt(netOvercharge)}
                </p>
              </div>
            </div>
          </div>

          {/* Recent audits table */}
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
              <h2 className="text-lg font-semibold text-gray-900">Recent Audits</h2>
              <Link
                href="/audit/new"
                className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
              >
                + New Audit
              </Link>
            </div>

            {allAudits.length === 0 ? (
              <div className="px-6 py-12 text-center text-gray-500">
                No audits yet. Create your first audit to get started.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="bg-gray-50 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      <th className="px-6 py-3">Audit Name</th>
                      <th className="px-6 py-3">Invoices</th>
                      <th className="px-6 py-3">Total Charged</th>
                      <th className="px-6 py-3">Total Expected</th>
                      <th className="px-6 py-3">Net Diff</th>
                      <th className="px-6 py-3">Flagged</th>
                      <th className="px-6 py-3">Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {allAudits.map((audit) => (
                      <tr key={audit.id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4">
                          <Link
                            href={`/audit/${audit.id}`}
                            className="text-blue-600 hover:underline font-medium"
                          >
                            {audit.name}
                          </Link>
                        </td>
                        <td className="px-6 py-4 text-gray-600">{audit.invoice_count}</td>
                        <td className="px-6 py-4 text-gray-600">{fmt(audit.total_charged)}</td>
                        <td className="px-6 py-4 text-gray-600">{fmt(audit.total_expected)}</td>
                        <td className={`px-6 py-4 font-medium ${(audit.net_diff ?? 0) >= 0 ? 'text-red-600' : 'text-green-600'}`}>
                          {fmt(audit.net_diff)}
                        </td>
                        <td className="px-6 py-4">
                          {audit.flagged_count > 0 ? (
                            <span className="inline-flex items-center gap-1 px-2 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-medium">
                              <AlertTriangle className="w-3 h-3" />
                              {audit.flagged_count}
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                              OK
                            </span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-gray-500 text-sm">{fmtDate(audit.created_at)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  )
}
