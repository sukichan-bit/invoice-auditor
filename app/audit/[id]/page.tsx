import { createClient } from '@/lib/supabase-server'
import { notFound } from 'next/navigation'
import Sidebar from '@/components/Sidebar'
import AuditReport from '@/components/AuditReport'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { SavedAudit } from '@/types'

export default async function AuditDetailPage({
  params,
}: {
  params: { id: string }
}) {
  const supabase = await createClient()
  const { data, error } = await supabase
    .from('audits')
    .select('*')
    .eq('id', params.id)
    .single()

  if (error || !data) {
    notFound()
  }

  const audit: SavedAudit = {
    id: data.id,
    name: data.name,
    invoice_count: data.invoice_count,
    total_charged: data.total_charged,
    total_expected: data.total_expected,
    net_diff: data.net_diff,
    flagged_count: data.flagged_count,
    results: data.results ?? [],
    rate_card_ids: data.rate_card_ids ?? [],
    created_by: data.created_by,
    created_at: data.created_at,
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 overflow-auto p-8">
        <div className="max-w-7xl mx-auto">
          <div className="mb-6">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 text-gray-500 hover:text-gray-900 transition-colors text-sm"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Dashboard
            </Link>
            <h1 className="text-2xl font-bold text-gray-900 mt-2">{audit.name}</h1>
            <p className="text-gray-500 text-sm mt-1">
              {new Date(audit.created_at).toLocaleDateString('en-HK', {
                year: 'numeric',
                month: 'long',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          </div>

          <AuditReport audit={audit} />
        </div>
      </main>
    </div>
  )
}
