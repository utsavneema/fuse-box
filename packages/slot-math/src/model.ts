/**
 * Fuse Box math model, version fusebox-v1.
 * 3 reels x 3 visible rows, 5 paylines, one wild (FUSE). Pays are multiples of the TOTAL bet for
 * three of a kind on a line; wins on different lines add up. The model is published in full
 * (GET /slots/model) so players can recompute any spin.
 */
export type SymbolId = 'FUSE' | 'SPARK' | 'BATTERY' | 'BULB' | 'PLUG' | 'SWITCH'

export interface SlotSymbol {
  id: SymbolId
  name: string
  wild: boolean
}

export interface Payline {
  id: number
  name: string
  rows: number[]
}

export type Paytable = Record<SymbolId, number>

export type Reel = SymbolId[]

export interface Model {
  readonly version: string
  readonly rows: number
  readonly symbols: SlotSymbol[]
  readonly wild: SymbolId
  readonly paytable: Paytable
  readonly paylines: Payline[]
  readonly reels: Reel[]
}

export const MODEL_VERSION = 'fusebox-v1'
export const ROWS = 3

export const SYMBOLS: SlotSymbol[] = [
  { id: 'FUSE', name: 'Fuse', wild: true },
  { id: 'SPARK', name: 'Spark', wild: false },
  { id: 'BATTERY', name: 'Battery', wild: false },
  { id: 'BULB', name: 'Bulb', wild: false },
  { id: 'PLUG', name: 'Plug', wild: false },
  { id: 'SWITCH', name: 'Switch', wild: false }
]

export const WILD: SymbolId = 'FUSE'

export const PAYTABLE: Paytable = { FUSE: 120, SPARK: 20, BATTERY: 8, BULB: 4, PLUG: 2, SWITCH: 1 }

// rows[i] = visible row (0 top, 2 bottom) read on reel i.
export const PAYLINES: Payline[] = [
  { id: 1, name: 'Middle', rows: [1, 1, 1] },
  { id: 2, name: 'Top', rows: [0, 0, 0] },
  { id: 3, name: 'Bottom', rows: [2, 2, 2] },
  { id: 4, name: 'Diagonal down', rows: [0, 1, 2] },
  { id: 5, name: 'Diagonal up', rows: [2, 1, 0] }
]

// 30 stops per reel: FUSE 1, SPARK 2, BATTERY 3, BULB 5, PLUG 8, SWITCH 11 — same counts, different order.
export const REELS: Reel[] = [
  ['BATTERY', 'SWITCH', 'PLUG', 'BULB', 'SWITCH', 'SWITCH', 'PLUG', 'SWITCH', 'SWITCH', 'BULB', 'SPARK', 'BATTERY', 'PLUG', 'SWITCH', 'PLUG', 'BULB', 'FUSE', 'PLUG', 'SWITCH', 'SWITCH', 'BATTERY', 'BULB', 'PLUG', 'SWITCH', 'SWITCH', 'SPARK', 'PLUG', 'BULB', 'SWITCH', 'PLUG'],
  ['PLUG', 'SPARK', 'BULB', 'SWITCH', 'PLUG', 'SWITCH', 'SWITCH', 'BATTERY', 'BULB', 'PLUG', 'SWITCH', 'SWITCH', 'PLUG', 'SWITCH', 'BULB', 'PLUG', 'SPARK', 'BATTERY', 'SWITCH', 'FUSE', 'BULB', 'PLUG', 'SWITCH', 'PLUG', 'SWITCH', 'SWITCH', 'BULB', 'BATTERY', 'PLUG', 'SWITCH'],
  ['PLUG', 'SWITCH', 'SWITCH', 'PLUG', 'BULB', 'SWITCH', 'SWITCH', 'PLUG', 'SPARK', 'BATTERY', 'BULB', 'PLUG', 'SWITCH', 'SWITCH', 'SWITCH', 'PLUG', 'BULB', 'SWITCH', 'BATTERY', 'PLUG', 'SWITCH', 'SWITCH', 'FUSE', 'SPARK', 'BULB', 'PLUG', 'PLUG', 'SWITCH', 'BATTERY', 'BULB']
]

export const MODEL: Model = Object.freeze({ version: MODEL_VERSION, rows: ROWS, symbols: SYMBOLS, wild: WILD, paytable: PAYTABLE, paylines: PAYLINES, reels: REELS })
