import { RateCardEntry } from '@/types'

// Column name normalisation map
const COL_MAP: Record<string, keyof RateCardEntry> = {
  carrier: 'carrier',
  'service type': 'service',
  service: 'service',
  'service_type': 'service',
  country: 'country',
  zone: 'country',
  'weight band': 'weight_band',
  weight_band: 'weight_band',
  weight: 'weight_band',
  'weight_band': 'weight_band',
  unit: 'unit',
  'rate (hkd)': 'rate',
  'rate(hkd)': 'rate',
  rate: 'rate',
  'rate_hkd': 'rate',
  price: 'rate',
}

function normaliseColName(col: string): keyof RateCardEntry | null {
  const lower = col.toLowerCase().trim()
  return COL_MAP[lower] ?? null
}

function normaliseRow(row: Record<string, unknown>): RateCardEntry | null {
  const entry: Partial<RateCardEntry> = {}
  for (const [rawKey, value] of Object.entries(row)) {
    const mapped = normaliseColName(rawKey)
    if (mapped) {
      if (mapped === 'rate') {
        const num = parseFloat(String(value).replace(/[^0-9.-]/g, ''))
        if (!isNaN(num)) entry.rate = num
      } else {
        entry[mapped] = String(value ?? '').trim() as never
      }
    }
  }

  if (!entry.service || entry.rate === undefined) return null

  return {
    carrier: entry.carrier ?? '',
    service: entry.service,
    country: entry.country ?? '*',
    weight_band: entry.weight_band ?? '*',
    unit: entry.unit ?? 'pcs',
    rate: entry.rate,
  }
}

function parseCsv(text: string): RateCardEntry[] {
  const lines = text.split(/\r?\n/).filter((l) => l.trim())
  if (lines.length < 2) return []

  const headers = lines[0].split(',').map((h) => h.trim().replace(/^"|"$/g, ''))
  const entries: RateCardEntry[] = []

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim().replace(/^"|"$/g, ''))
    const row: Record<string, unknown> = {}
    headers.forEach((h, idx) => {
      row[h] = cols[idx] ?? ''
    })
    const entry = normaliseRow(row)
    if (entry) entries.push(entry)
  }

  return entries
}

async function parseXlsx(buffer: Buffer): Promise<RateCardEntry[]> {
  // Dynamic import to avoid issues with SSR
  const XLSX = await import('xlsx')
  const workbook = XLSX.read(buffer, { type: 'buffer' })
  const allEntries: RateCardEntry[] = []

  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName]
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: '',
    })
    for (const row of rows) {
      const entry = normaliseRow(row)
      if (entry) allEntries.push(entry)
    }
  }

  return allEntries
}

async function parsePdfRateCard(
  buffer: Buffer,
  apiKey: string
): Promise<RateCardEntry[]> {
  const base64Pdf = buffer.toString('base64')

  const prompt = `Extract the rate table from this rate card PDF. Return ONLY a valid JSON array (no markdown fences, no extra text) of objects with these exact fields:
[
  {
    "carrier": "string or empty string",
    "service": "string - service type name",
    "country": "string - destination country/zone, use * if global",
    "weight_band": "string - weight band e.g. 0.5kg or * if not applicable",
    "unit": "string - pcs, kg, shipment, pct, etc",
    "rate": number
  }
]
Return only the raw JSON array. No explanation.`

  const body = {
    contents: [
      {
        parts: [
          {
            inline_data: {
              mime_type: 'application/pdf',
              data: base64Pdf,
            },
          },
          { text: prompt },
        ],
      },
    ],
    generationConfig: {
      temperature: 0,
      responseMimeType: 'application/json',
    },
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }
  )

  if (!response.ok) {
    const errText = await response.text()
    throw new Error(`Gemini API error ${response.status}: ${errText}`)
  }

  const data = await response.json()
  let rawText: string =
    data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '[]'

  rawText = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim()

  const parsed: RateCardEntry[] = JSON.parse(rawText)
  return parsed
}

export async function parseRateCardFile(
  buffer: Buffer,
  filename: string,
  apiKey: string
): Promise<RateCardEntry[]> {
  const lower = filename.toLowerCase()

  if (lower.endsWith('.csv')) {
    const text = buffer.toString('utf-8')
    return parseCsv(text)
  }

  if (lower.endsWith('.xlsx') || lower.endsWith('.xls')) {
    return parseXlsx(buffer)
  }

  if (lower.endsWith('.pdf')) {
    return parsePdfRateCard(buffer, apiKey)
  }

  throw new Error(`Unsupported file type: ${filename}`)
}
