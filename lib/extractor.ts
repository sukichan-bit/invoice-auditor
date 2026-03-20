import { ExtractedInvoice } from '@/types'

export async function extractInvoice(
  pdfBuffer: Buffer,
  apiKey: string
): Promise<ExtractedInvoice> {
  const base64Pdf = pdfBuffer.toString('base64')

  const prompt = `Extract the following fields from this invoice PDF and return ONLY valid JSON (no markdown fences, no extra text):
{
  "carrier": "string - the carrier/vendor name",
  "invoice_number": "string",
  "invoice_date": "string - ISO date YYYY-MM-DD",
  "due_date": "string - ISO date YYYY-MM-DD or null",
  "currency": "string - e.g. HKD, USD",
  "total_charged": number,
  "line_items": [
    {
      "description": "string - full line description",
      "service": "string - service type name",
      "country": "string - destination country or zone, use * if global/any",
      "weight_band": "string - weight band e.g. 0.5kg, 1kg, or * if not applicable",
      "unit": "string - pcs, kg, shipment, pct, etc",
      "qty": number,
      "unit_price": number,
      "charged": number,
      "base_for_pct": number or null
    }
  ]
}
Return only raw JSON. No explanation.`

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
          {
            text: prompt,
          },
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
    const errorText = await response.text()
    throw new Error(`Gemini API error ${response.status}: ${errorText}`)
  }

  const data = await response.json()
  let rawText: string =
    data?.candidates?.[0]?.content?.parts?.[0]?.text ?? ''

  // Strip markdown fences if present
  rawText = rawText
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim()

  const parsed: ExtractedInvoice = JSON.parse(rawText)
  return parsed
}
