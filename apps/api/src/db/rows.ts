// Row shapes as `pg` returns them: BIGINT/NUMERIC parsed to numbers, timestamps to ISO strings (libs/db.ts).
import type { SymbolId } from '@fuse-box/slot-math'

export type Role = 'player' | 'admin'
export type LedgerKind = 'signup_bonus' | 'faucet' | 'bet' | 'win'

export interface UserRow {
  id: string
  username: string
  password_hash: string
  role: Role
  last_faucet_at: string | null
  created_at: string
}

export interface SettingsRow {
  id: boolean
  enabled: boolean
  min_bet: number
  max_bet: number
  updated_at: string
}

export interface LedgerRow {
  id: number
  user_id: string
  kind: LedgerKind
  amount: number
  balance_after: number
  ref_type: string
  ref_id: string
  created_at: string
}

export interface SeedRow {
  id: number
  user_id: string
  server_seed: string
  server_seed_hash: string
  client_seed: string
  nonce: number
  active: boolean
  created_at: string
  revealed_at: string | null
}

export interface SpinWin {
  line: number
  symbol: SymbolId
  multiplier: number
  wilds: number
  payout: number
}

export interface SpinRow {
  id: number
  user_id: string
  seed_id: number
  nonce: number
  amount: number
  stops: number[]
  wins: SpinWin[]
  total_multiplier: number
  payout: number
  model_version: string
  created_at: string
}
