import { createClient } from '@/lib/supabase-server'
import Sidebar from '@/components/Sidebar'
import RateCardLibrary from '@/components/RateCardLibrary'
import { SavedRateCard } from '@/types'

export default async function RateCardsPage() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('rate_cards')
    .select('*')
    .order('created_at', { ascending: false })

  const rateCards: SavedRateCard[] = (data ?? []).map((c) => ({
    id: c.id,
    name: c.name,
    carrier: c.carrier,
    entries: c.entries ?? [],
    file_name: c.file_name,
    created_by: c.created_by,
    created_at: c.created_at,
  }))

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar />
      <main className="flex-1 overflow-auto p-8">
        <div className="max-w-5xl mx-auto">
          <h1 className="text-2xl font-bold text-gray-900 mb-6">Rate Card Library</h1>
          <RateCardLibrary initialRateCards={rateCards} />
        </div>
      </main>
    </div>
  )
}
