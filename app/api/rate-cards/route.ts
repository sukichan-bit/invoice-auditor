import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { parseRateCardFile } from '@/lib/rate-card-parser'

export async function GET() {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('rate_cards')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch (err) {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const {
      data: { session },
    } = await supabase.auth.getSession()

    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const formData = await request.formData()
    const name = formData.get('name') as string
    const carrier = formData.get('carrier') as string
    const file = formData.get('file') as File | null

    if (!name || !carrier || !file) {
      return NextResponse.json(
        { error: 'name, carrier, and file are required' },
        { status: 400 }
      )
    }

    const apiKey = process.env.GEMINI_API_KEY!
    const buffer = Buffer.from(await file.arrayBuffer())
    const entries = await parseRateCardFile(buffer, file.name, apiKey)

    const { data: savedCard, error: insertError } = await supabase
      .from('rate_cards')
      .insert({
        name,
        carrier,
        entries,
        file_name: file.name,
        created_by: session.user.id,
      })
      .select()
      .single()

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 })
    }

    return NextResponse.json(savedCard)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
