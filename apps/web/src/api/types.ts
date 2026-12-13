// Response shapes of the Fuse Box API (/api/v1). Money is integer minor units (100 = 1.00).
import type { Grid, Model, SymbolId } from '@fuse-box/slot-math'

export type Role = 'player' | 'admin'
export type LedgerKind = 'signup_bonus' | 'faucet' | 'bet' | 'win'

export interface User {
  id: string
  username: string
  role: Role
}

export interface AuthResult {
  token: string
  user: User
}

export interface Me {
  user: User
  balance: number
}

export interface Settings {
  enabled: boolean
  minBet: number
  maxBet: number
}

export interface ModelStats {
  rtp: number
  totalReturn: number
  combinations: number
  hitFrequency: number
  profitableFrequency: number
  standardDeviation: number
  maxMultiplier: number
}

export interface ModelInfo {
  model: Model
  stats: ModelStats
  settings: Settings
}

export interface SpinWin {
  line: number
  symbol: SymbolId
  multiplier: number
  wilds: number
  payout: number
}

export interface Spin {
  id: number
  amount: number
  stops: number[]
  grid: Grid
  wins: SpinWin[]
  totalMultiplier: number
  payout: number
  nonce: number
  clientSeed: string
  serverSeedHash: string
  serverSeed: string | null
  modelVersion: string
  createdAt: string
}

export interface SpinResponse {
  spin: Spin
  balance: number
}

export interface SpinPage {
  spins: Spin[]
  nextBeforeId: number | null
}

export interface LedgerEntry {
  id: number
  kind: LedgerKind
  amount: number
  balanceAfter: number
  refType: string
  refId: string
  createdAt: string
}

export interface LedgerPage {
  entries: LedgerEntry[]
  nextBeforeId: number | null
}

export interface SeedState {
  serverSeedHash: string
  clientSeed: string
  nonce: number
}

export interface RevealedSeed {
  serverSeed: string
  serverSeedHash: string
  clientSeed: string
  lastNonce: number
}

export interface RotateResult {
  revealed: RevealedSeed
  current: SeedState
}

export interface FaucetResult {
  balance: number
  credited: number
}

export interface AdminStats {
  spins: number
  players: number
  wagered: number
  paidOut: number
  actualRtp: number | null
  theoreticalRtp: number
  hitRate: number | null
  biggestWin: { username: string, multiplier: number, payout: number } | null
}

export interface ErrorDetail {
  location?: string
  path?: string
  message?: string
}
