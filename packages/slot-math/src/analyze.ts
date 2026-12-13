import { MODEL } from './model.ts'
import type { Model, SymbolId } from './model.ts'
import { evaluateGrid, gridFromStops } from './engine.ts'

export interface SymbolStats {
  symbol: SymbolId
  lineWins: number
  rtpContribution: number
}

export interface OutcomeBucket {
  multiplier: number
  count: number
  probability: number
}

export interface ModelAnalysis {
  version: string
  combinations: number
  totalReturn: number
  rtp: number
  hitFrequency: number
  profitableFrequency: number
  standardDeviation: number
  maxMultiplier: number
  bySymbol: SymbolStats[]
  distribution: OutcomeBucket[]
}

/**
 * Exact par sheet: walks every combination of reel stops (30^3 = 27,000 for this model), so the
 * return to player is an exact fraction, not a simulation estimate.
 */
export const analyzeModel = (model: Model = MODEL): ModelAnalysis => {
  const lengths = model.reels.map((r) => r.length)
  const combos = lengths.reduce((a, b) => a * b, 1)
  let totalReturn = 0
  let sumSquares = 0
  let hits = 0
  let profitable = 0
  let maxMultiplier = 0
  const bySymbol = Object.fromEntries(Object.keys(model.paytable).map((s) => [s, { lineWins: 0, returned: 0 }])) as Record<SymbolId, { lineWins: number, returned: number }>
  const distribution = new Map<number, number>()

  const stops: number[] = new Array(lengths.length).fill(0)
  for (let c = 0; c < combos; c++) {
    let rest = c
    for (let i = lengths.length - 1; i >= 0; i--) { stops[i] = rest % lengths[i]; rest = Math.floor(rest / lengths[i]) }
    const { wins, totalMultiplier } = evaluateGrid(gridFromStops(stops, model), model)
    totalReturn += totalMultiplier
    sumSquares += totalMultiplier * totalMultiplier
    if (totalMultiplier > 0) hits++
    if (totalMultiplier > 1) profitable++
    if (totalMultiplier > maxMultiplier) maxMultiplier = totalMultiplier
    distribution.set(totalMultiplier, (distribution.get(totalMultiplier) ?? 0) + 1)
    for (const w of wins) { bySymbol[w.symbol].lineWins++; bySymbol[w.symbol].returned += w.multiplier }
  }

  const rtp = totalReturn / combos
  return {
    version: model.version,
    combinations: combos,
    totalReturn, // RTP = totalReturn / combinations, exactly
    rtp,
    hitFrequency: hits / combos,
    profitableFrequency: profitable / combos,
    standardDeviation: Math.sqrt(sumSquares / combos - rtp * rtp),
    maxMultiplier,
    bySymbol: (Object.entries(bySymbol) as Array<[SymbolId, { lineWins: number, returned: number }]>).map(([symbol, s]) => ({ symbol, lineWins: s.lineWins, rtpContribution: s.returned / combos })),
    distribution: [...distribution.entries()].sort((a, b) => a[0] - b[0]).map(([multiplier, count]) => ({ multiplier, count, probability: count / combos }))
  }
}
