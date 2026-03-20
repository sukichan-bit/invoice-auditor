export interface RateCardEntry {
  carrier?: string
  service: string
  country: string
  weight_band: string
  unit: string
  rate: number
}

export interface InvoiceLine {
  description: string
  service: string
  country: string
  weight_band: string
  unit: string
  qty: number
  unit_price: number
  charged: number
  base_for_pct?: number
}

export interface ExtractedInvoice {
  carrier: string
  invoice_number: string
  invoice_date: string
  due_date?: string
  currency: string
  total_charged: number
  line_items: InvoiceLine[]
}

export interface LineResult {
  description: string
  service: string
  country: string
  weight_band: string
  unit: string
  qty: number
  unit_price: number
  charged: number
  base_for_pct?: number
  matched_rate?: number
  expected?: number
  diff?: number
  var_pct?: number
  flagged: boolean
  no_rate: boolean
  match_method?: string
}

export interface AuditResult {
  carrier: string
  invoice_number: string
  invoice_date: string
  due_date?: string
  currency: string
  total_charged: number
  total_expected: number
  net_diff: number
  flagged_count: number
  lines: LineResult[]
}

export interface SavedRateCard {
  id: string
  name: string
  carrier: string
  entries: RateCardEntry[]
  file_name?: string
  created_by?: string
  created_at: string
}

export interface SavedAudit {
  id: string
  name: string
  invoice_count: number
  total_charged: number | null
  total_expected: number | null
  net_diff: number | null
  flagged_count: number
  results: AuditResult[]
  rate_card_ids: string[]
  created_by?: string
  created_at: string
}
