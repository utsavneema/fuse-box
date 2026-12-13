import { hmacSha256Hex, sha256Hex, unitFromHex } from './hash.ts'
import { MODEL } from './model.ts'
import type { Model, SymbolId } from './model.ts'

/** grid[reel][row] */
export type Grid = SymbolId[][]

export interface LineWin {
  symbol: SymbolId
  multiplier: number
}

export interface Win {
  line: number
  symbol: SymbolId
  multiplier: number
  wilds: number
}

export interface GridEvaluation {
  wins: Win[]
  totalMultiplier: number
}

export interface SpinResult extends GridEvaluation {
  stops: number[]
  grid: Grid
}

export interface SpinRecord {
  serverSeed: string
  serverSeedHash: string
  clientSeed: string
  nonce: number
  stops: number[]
  totalMultiplier: number
}

export interface SpinVerification {
  hashOk: boolean
  stopsOk: boolean
  payOk: boolean
  valid: boolean
  computed: SpinResult
}

/**
 * Provably-fair reel stops. Reel i stops at floor(r_i * reelLength) where
 * r_i = first 52 bits of HMAC_SHA256(serverSeed, "clientSeed:nonce:i").
 */
export const spinStops = (serverSeed: string, clientSeed: string, nonce: number, model: Model = MODEL): number[] =>
  model.reels.map((reel, i) => Math.floor(unitFromHex(hmacSha256Hex(serverSeed, `${clientSeed}:${nonce}:${i}`)) * reel.length))

/** grid[reel][row]: the stop symbol sits in the top row, the next two strip positions below it. */
export const gridFromStops = (stops: number[], model: Model = MODEL): Grid =>
  model.reels.map((reel, i) => Array.from({ length: model.rows }, (_, row) => reel[(stops[i] + row) % reel.length]))

/** Three of a kind with wild substitution. All wilds pay the wild's own line pay. */
export const evaluateLine = (symbols: SymbolId[], model: Model = MODEL): LineWin | null => {
  if (symbols.every((s) => s === model.wild)) return { symbol: model.wild, multiplier: model.paytable[model.wild] }
  const target = symbols.find((s) => s !== model.wild) as SymbolId
  if (symbols.every((s) => s === target || s === model.wild)) return { symbol: target, multiplier: model.paytable[target] }
  return null
}

export const evaluateGrid = (grid: Grid, model: Model = MODEL): GridEvaluation => {
  const wins: Win[] = []
  for (const line of model.paylines) {
    const symbols = line.rows.map((row, reel) => grid[reel][row])
    const win = evaluateLine(symbols, model)
    if (win) wins.push({ line: line.id, symbol: win.symbol, multiplier: win.multiplier, wilds: symbols.filter((s) => s === model.wild).length })
  }
  return { wins, totalMultiplier: wins.reduce((sum, w) => sum + w.multiplier, 0) }
}

export const spin = (serverSeed: string, clientSeed: string, nonce: number, model: Model = MODEL): SpinResult => {
  const stops = spinStops(serverSeed, clientSeed, nonce, model)
  const grid = gridFromStops(stops, model)
  return { stops, grid, ...evaluateGrid(grid, model) }
}

export const verifySpin = ({ serverSeed, serverSeedHash, clientSeed, nonce, stops, totalMultiplier }: SpinRecord, model: Model = MODEL): SpinVerification => {
  const result = spin(serverSeed, clientSeed, nonce, model)
  const hashOk = sha256Hex(serverSeed) === serverSeedHash
  const stopsOk = result.stops.every((s, i) => s === stops[i])
  const payOk = result.totalMultiplier === totalMultiplier
  return { hashOk, stopsOk, payOk, valid: hashOk && stopsOk && payOk, computed: result }
}
