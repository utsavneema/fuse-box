const creditFormatter = new Intl.NumberFormat('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })
const intFormatter = new Intl.NumberFormat('en-US')

type Numberish = number | string | null | undefined

const isMissing = (v: Numberish): boolean => v === null || v === undefined || Number.isNaN(Number(v))

// Money arrives as integer minor units (100 = 1.00 credit).
export const formatCredits = (minor: Numberish): string => (isMissing(minor) ? '—' : creditFormatter.format(Number(minor) / 100))

export const formatSignedCredits = (minor: Numberish): string => {
  if (isMissing(minor)) return '—'
  const n = Number(minor)
  return `${n > 0 ? '+' : n < 0 ? '−' : ''}${creditFormatter.format(Math.abs(n) / 100)}`
}

export const formatInt = (n: Numberish): string => (isMissing(n) ? '—' : intFormatter.format(Number(n)))

// Accepts "10", "10.5", "10.50". Returns minor units, or null when the text is not an amount.
export const parseCredits = (text: string | null | undefined): number | null => {
  const value = String(text ?? '').trim().replace(/,/g, '')
  if (!/^\d+(\.\d{0,2})?$/.test(value) && !/^\.\d{1,2}$/.test(value)) return null
  const x = Number(value)
  if (!Number.isFinite(x)) return null
  return Math.round(x * 100)
}

export const minorToInput = (minor: Numberish): string => (Number(minor) / 100).toFixed(2)

// This model only pays whole multiples, but older or future models might not.
export const formatMultiplier = (m: Numberish): string => {
  if (isMissing(m)) return '—'
  const n = Number(m)
  return `${Number.isInteger(n) ? n : n.toFixed(2)}×`
}

export const formatPercent = (fraction: Numberish, digits = 2): string => (isMissing(fraction) ? '—' : `${(Number(fraction) * 100).toFixed(digits)}%`)

export const formatTime = (iso: string | null | undefined): string => {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
}

export const formatClock = (iso: string | null | undefined): string => {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export const formatDateTime = (iso: string | null | undefined): string => {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit', second: '2-digit' })
}
