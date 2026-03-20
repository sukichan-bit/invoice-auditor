import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase-server'
import { extractInvoice } from '@/lib/extractor'
import { auditInvoice } from '@/lib/matcher'
import { parseRateCardFile } from '@/lib/rate-card-parser'
import { RateCardEntry, AuditResult } from '@/types'

export async function GET() {
  try {
    const supabase = await createClient()
    const { data, error } = await supabase
      .from('audits')
      .select(
        'id, name, invoice_count, total_charged, total_expected, net_diff, flagged_count, created_at, rate_card_ids'
      )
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
    const auditName =
      (formData.get('auditName') as string) ||
      `Audit ${new Date().toISOString().slice(0, 10)}`
    const rateCardIds = formData.getAll('rateCardIds') as string[]
    const invoiceFiles = formData.getAll('invoiceFiles') as File[]
    const rateCardFiles = formData.getAll('rateCardFiles') as File[]

    const apiKey = process.env.GEMINI_API_KEY!

    // Collect rate card entries from uploaded files
    const allEntries: RateCardEntry[] = []

    for (const file of rateCardFiles) {
      if (file.size === 0) continue
      const buffer = Buffer.from(await file.arrayBuffer())
      const entries = await parseRateCardFile(buffer, file.name, apiKey)
      allEntries.push(...entries)
    }

    // Fetch saved rate cards from DB
    if (rateCardIds.length > 0) {
      const { data: savedCards, error: rcError } = await supabase
        .from('rate_cards')
        .select('entries')
        .in('id', rateCardIds)

      if (!rcError && savedCards) {
        for (const card of savedCards) {
          const entries = card.entries as RateCardEntry[]
          allEntries.push(...entries)
        }
      }
    }

    // Process each invoice
    const results: AuditResult[] = []

    for (const file of invoiceFiles) {
      if (file.size === 0) continue
      const buffer = Buffer.from(await file.arrayBuffer())
      const invoice = await extractInvoice(buffer, apiKey)
      const result = auditInvoice(invoice, allEntries)
      results.push(result)
    }

    // Aggregate totals
    const totalCharged = results.reduce((s, r) => s + r.total_charged, 0)
    const totalExpected = results.reduce((s, r) => s + r.total_expected, 0)
    const netDiff = totalCharged - totalExpected
    const flaggedCount = results.reduce((s, r) => s + r.flagged_count, 0)

    // Save to DB
    const { data: savedAudit, error: insertError } = await supabase
      .from('audits')
      .insert({
        name: auditName,
        invoice_count: results.length,
        total_charged: totalCharged,
        total_expected: totalExpected,
        net_diff: netDiff,
        flagged_count: flaggedCount,
        results: results,
        rate_card_ids: rateCardIds,
        created_by: session.user.id,
      })
      .select()
      .single()

    if (insertError) {
      return NextResponse.json({ error: insertError.message }, { status: 500 })
    }

    return NextResponse.json(savedAudit)
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error'
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
