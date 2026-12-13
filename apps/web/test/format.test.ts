import { describe, expect, it } from 'vitest'
import { formatCredits, formatInt, formatMultiplier, formatPercent, formatSignedCredits, formatTime, minorToInput, parseCredits } from '../src/lib/format.ts'

describe('money formatting (minor units)', () => {
  it('formats credits with two decimals and a dash when missing', () => {
    expect(formatCredits(123456)).toBe('1,234.56')
    expect(formatCredits(0)).toBe('0.00')
    expect(formatCredits(null)).toBe('—')
    expect(formatCredits('abc')).toBe('—')
  })

  it('signs amounts with a real minus sign', () => {
    expect(formatSignedCredits(250)).toBe('+2.50')
    expect(formatSignedCredits(-1000)).toBe('−10.00')
    expect(formatSignedCredits(0)).toBe('0.00')
  })

  it('formats integers, multipliers and percentages', () => {
    expect(formatInt(27000)).toBe('27,000')
    expect(formatMultiplier(124)).toBe('124×')
    expect(formatMultiplier(2.5)).toBe('2.50×')
    expect(formatPercent(0.960556, 4)).toBe('96.0556%')
    expect(formatPercent(undefined)).toBe('—')
  })

  it('returns a dash for missing or invalid times', () => {
    expect(formatTime(null)).toBe('—')
    expect(formatTime('not a date')).toBe('—')
  })
})

describe('parseCredits', () => {
  it('accepts whole and decimal amounts', () => {
    expect(parseCredits('10')).toBe(1000)
    expect(parseCredits('10.5')).toBe(1050)
    expect(parseCredits('1,000.25')).toBe(100025)
    expect(parseCredits('.5')).toBe(50)
  })

  it('rejects anything that is not an amount', () => {
    expect(parseCredits('')).toBeNull()
    expect(parseCredits('1.234')).toBeNull()
    expect(parseCredits('-1')).toBeNull()
    expect(parseCredits('ten')).toBeNull()
    expect(parseCredits(null)).toBeNull()
  })

  it('round-trips through the input format', () => {
    expect(minorToInput(1050)).toBe('10.50')
    expect(parseCredits(minorToInput(12345))).toBe(12345)
  })
})
