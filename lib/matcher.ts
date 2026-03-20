import { RateCardEntry, InvoiceLine, LineResult, AuditResult, ExtractedInvoice } from '@/types'

function normSvc(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^\w\s]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
}

function levenshtein(a: string, b: string): number {
  const m = a.length
  const n = b.length
  const dp: number[][] = Array.from({ length: m + 1 }, (_, i) =>
    Array.from({ length: n + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0))
  )
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (a[i - 1] === b[j - 1]) {
        dp[i][j] = dp[i - 1][j - 1]
      } else {
        dp[i][j] = 1 + Math.min(dp[i - 1][j], dp[i][j - 1], dp[i - 1][j - 1])
      }
    }
  }
  return dp[m][n]
}

function stringSimilarity(a: string, b: string): number {
  const na = normSvc(a)
  const nb = normSvc(b)
  if (na === nb) return 1
  const maxLen = Math.max(na.length, nb.length)
  if (maxLen === 0) return 1
  return 1 - levenshtein(na, nb) / maxLen
}

function countryMatches(entryCountry: string, lineCountry: string): boolean {
  if (entryCountry === '*') return true
  return normSvc(entryCountry) === normSvc(lineCountry)
}

function weightBandMatches(entryWb: string, lineWb: string): boolean {
  if (entryWb === '*') return true
  return normSvc(entryWb) === normSvc(lineWb)
}

function lookupRate(
  line: InvoiceLine,
  entries: RateCardEntry[]
): { entry: RateCardEntry; method: string } | null {
  const normService = normSvc(line.service)
  const normCountry = normSvc(line.country)
  const normWb = normSvc(line.weight_band)

  // Pass 1: exact service + country + weight_band
  for (const e of entries) {
    if (
      normSvc(e.service) === normService &&
      countryMatches(e.country, line.country) &&
      weightBandMatches(e.weight_band, line.weight_band)
    ) {
      if (normSvc(e.country) === normCountry && normSvc(e.weight_band) === normWb) {
        return { entry: e, method: 'exact_service_country_weight' }
      }
    }
  }

  // Pass 1b: exact service + country + weight_band with wildcard
  for (const e of entries) {
    if (
      normSvc(e.service) === normService &&
      countryMatches(e.country, line.country) &&
      weightBandMatches(e.weight_band, line.weight_band)
    ) {
      return { entry: e, method: 'exact_service_country_weight_wildcard' }
    }
  }

  // Pass 2: exact service + country (any weight band)
  for (const e of entries) {
    if (
      normSvc(e.service) === normService &&
      countryMatches(e.country, line.country)
    ) {
      return { entry: e, method: 'exact_service_country' }
    }
  }

  // Pass 3: exact service (any country)
  for (const e of entries) {
    if (normSvc(e.service) === normService) {
      return { entry: e, method: 'exact_service' }
    }
  }

  // Pass 4: fuzzy service >= 0.75
  let bestMatch: { entry: RateCardEntry; sim: number } | null = null
  for (const e of entries) {
    const sim = stringSimilarity(e.service, line.service)
    if (sim >= 0.75) {
      if (!bestMatch || sim > bestMatch.sim) {
        bestMatch = { entry: e, sim }
      }
    }
  }
  if (bestMatch) {
    return { entry: bestMatch.entry, method: 'fuzzy_service' }
  }

  return null
}

function calcExpected(
  entry: RateCardEntry,
  line: InvoiceLine
): number {
  if (entry.unit === 'pct') {
    return (entry.rate / 100) * (line.base_for_pct ?? line.charged)
  }
  return entry.rate * line.qty
}

export function auditInvoice(
  invoice: ExtractedInvoice,
  rateCards: RateCardEntry[]
): AuditResult {
  const lines: LineResult[] = invoice.line_items.map((line) => {
    const lookup = lookupRate(line, rateCards)
    if (!lookup) {
      return {
        description: line.description,
        service: line.service,
        country: line.country,
        weight_band: line.weight_band,
        unit: line.unit,
        qty: line.qty,
        unit_price: line.unit_price,
        charged: line.charged,
        base_for_pct: line.base_for_pct,
        flagged: false,
        no_rate: true,
      }
    }

    const { entry, method } = lookup
    const expected = calcExpected(entry, line)
    const diff = line.charged - expected
    const var_pct = expected !== 0 ? (diff / expected) * 100 : 0
    const flagged = Math.abs(var_pct) > 5

    return {
      description: line.description,
      service: line.service,
      country: line.country,
      weight_band: line.weight_band,
      unit: line.unit,
      qty: line.qty,
      unit_price: line.unit_price,
      charged: line.charged,
      base_for_pct: line.base_for_pct,
      matched_rate: entry.rate,
      expected,
      diff,
      var_pct,
      flagged,
      no_rate: false,
      match_method: method,
    }
  })

  // Sort by country: named first, '*' last
  lines.sort((a, b) => {
    const aIsStar = a.country === '*'
    const bIsStar = b.country === '*'
    if (aIsStar && !bIsStar) return 1
    if (!aIsStar && bIsStar) return -1
    return a.country.localeCompare(b.country)
  })

  const total_charged = lines.reduce((s, l) => s + l.charged, 0)
  const total_expected = lines
    .filter((l) => !l.no_rate)
    .reduce((s, l) => s + (l.expected ?? 0), 0)
  const net_diff = total_charged - total_expected
  const flagged_count = lines.filter((l) => l.flagged || l.no_rate).length

  return {
    carrier: invoice.carrier,
    invoice_number: invoice.invoice_number,
    invoice_date: invoice.invoice_date,
    due_date: invoice.due_date,
    currency: invoice.currency,
    total_charged,
    total_expected,
    net_diff,
    flagged_count,
    lines,
  }
}
