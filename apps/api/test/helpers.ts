import request from 'supertest'
import { pool, withTransaction } from '#src/libs/db.ts'
import { createContext } from '#src/libs/context.ts'
import { createApp } from '#src/app.ts'
import { seedSettings } from '#src/db/seeds.ts'
import { RegisterService } from '#src/services/auth/register.service.ts'
import { signToken } from '#src/helpers/token.helpers.ts'
import type { AuthUser } from '#src/helpers/token.helpers.ts'
import type { Role } from '#src/db/rows.ts'

export type TestUser = AuthUser & { token: string }

export const app = createApp()
export const api = () => request(app)
export const auth = (user: { token: string }) => ({ authorization: `Bearer ${user.token}` })

export const resetDatabase = async () => {
  await pool.query('TRUNCATE users, wallets, ledger_entries, settings, slot_seeds, spins RESTART IDENTITY CASCADE')
  await seedSettings(pool)
}

export const createPlayer = async (username: string, { balance, role = 'player' }: { balance?: number, role?: Role } = {}): Promise<TestUser> => {
  const { user } = await RegisterService.run({ username, password: 'password123', role }, createContext())
  if (balance !== undefined) await setBalance(user.id, balance)
  return { ...user, token: signToken(user) }
}

// Test-only: adjusts the balance with a matching ledger row so the ledger invariant still holds.
export const setBalance = (userId: string, balance: number) => withTransaction(createContext(), async (ctx) => {
  const { rows } = await ctx.db.query<{ balance: number }>('SELECT balance FROM wallets WHERE user_id = $1 FOR UPDATE', [userId])
  const delta = balance - rows[0].balance
  if (delta === 0) return
  await ctx.db.query('UPDATE wallets SET balance = $2 WHERE user_id = $1', [userId, balance])
  await ctx.db.query(
    `INSERT INTO ledger_entries (user_id, kind, amount, balance_after, ref_type, ref_id)
     VALUES ($1, 'faucet', $2, $3, 'test', gen_random_uuid()::text)`,
    [userId, delta, balance]
  )
})

/** Wallets whose balance differs from the sum of their ledger (must always be empty). */
export const ledgerMismatches = async () => (await pool.query<{ user_id: string }>(
  `SELECT w.user_id FROM wallets w LEFT JOIN ledger_entries l ON l.user_id = w.user_id
   GROUP BY w.user_id, w.balance HAVING w.balance <> COALESCE(SUM(l.amount), 0)`
)).rows
