import { createClient } from '@/lib/supabase-server'
import Sidebar from '@/components/Sidebar'
import AuditForm from '@/components/AuditForm'
import { SavedRateCard } from '@/types'

export default async function NewAuditPage() {
  const supabase = await createClient()

  const { data: rateCards } = await supabase
    .from('rate_cards')
    .select('id, name, carrier, entries, file_name, created_at')
    .order('created_at', { ascending: false })

  const cards: SavedRateCard[] = (rateCards ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    carrier: c.carrier,
    entries: c.entries,
    file_name: c.file_name,
    created_at: c.created_at,
  }))

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 overflow-auto p-8">
        <div className="max-w-3xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">New Audit</h1>
          <AuditForm rateCards={cards} />
        </div>
      </main>
    </div>
  )
}
