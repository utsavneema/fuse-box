import { describe, expect, it } from 'vitest'
import { analyzeModel, evaluateLine, gridFromStops, MODEL, PAYTABLE, REELS } from '../src/index.ts'
import type { SymbolId } from '../src/index.ts'

describe('fusebox-v1 model', () => {
  it('has the published symbol counts on every reel', () => {
    const expected = { FUSE: 1, SPARK: 2, BATTERY: 3, BULB: 5, PLUG: 8, SWITCH: 11 }
    for (const reel of REELS) {
      expect(reel).toHaveLength(30)
      for (const [symbol, n] of Object.entries(expected)) expect(reel.filter((s) => s === symbol)).toHaveLength(n)
    }
  })

  it('returns exactly 25935 / 27000 = 96.0556% (exhaustive, not simulated)', () => {
    const a = analyzeModel()
    expect(a.combinations).toBe(27000)
    expect(a.totalReturn).toBe(25935)
    expect(a.rtp).toBeCloseTo(0.960556, 6)
    expect(a.maxMultiplier).toBe(124)
    expect(a.hitFrequency).toBeCloseTo(0.4221, 4)
  })

  it('matches the closed form: per-line RTP depends only on symbol counts', () => {
    // P(line = X) = prod(count_i(X) + wilds_i) / 30^3 - prod(wilds_i) / 30^3, for each of the 5 lines.
    const n = 30 ** 3
    const c = (id: SymbolId): number[] => REELS.map((r) => r.filter((s) => s === id).length)
    const w = c('FUSE')
    const prod = (xs: number[]): number => xs.reduce((a, b) => a * b, 1)
    let perLine = PAYTABLE.FUSE * prod(w)
    for (const id of ['SPARK', 'BATTERY', 'BULB', 'PLUG', 'SWITCH'] as const) {
      perLine += PAYTABLE[id] * (prod(c(id).map((x, i) => x + w[i])) - prod(w))
    }
    expect(perLine * MODEL.paylines.length).toBe(analyzeModel().totalReturn)
    expect(n).toBe(27000)
  })
})

describe('line evaluation', () => {
  it('pays three of a kind with wild substitution', () => {
    expect(evaluateLine(['BULB', 'BULB', 'BULB'])).toEqual({ symbol: 'BULB', multiplier: 4 })
    expect(evaluateLine(['FUSE', 'SPARK', 'FUSE'])).toEqual({ symbol: 'SPARK', multiplier: 20 })
    expect(evaluateLine(['FUSE', 'FUSE', 'FUSE'])).toEqual({ symbol: 'FUSE', multiplier: 120 })
  })

  it('does not pay mixed symbols', () => {
    expect(evaluateLine(['BULB', 'FUSE', 'PLUG'])).toBeNull()
    expect(evaluateLine(['SWITCH', 'SWITCH', 'PLUG'])).toBeNull()
  })

  it('reads the grid top-down from each stop and wraps around the strip', () => {
    expect(gridFromStops([29, 0, 0])[0]).toEqual([REELS[0][29], REELS[0][0], REELS[0][1]])
  })
})
