import { errors } from '#src/errors/app.error.ts'
import type { Context } from '#src/libs/context.ts'
import type { LedgerKind } from '#src/db/rows.ts'

interface LedgerWrite {
  userId: string
  kind: LedgerKind
  amount: number
  balanceAfter: number
  refType: string
  refId: string | number
}

const writeLedger = (ctx: Context, { userId, kind, amount, balanceAfter, refType, refId }: LedgerWrite) => ctx.db.query(
  `INSERT INTO ledger_entries (user_id, kind, amount, balance_after, ref_type, ref_id)
   VALUES ($1, $2, $3, $4, $5, $6)`,
  [userId, kind, amount, balanceAfter, refType, String(refId)]
)

/**
 * Debit in one conditional statement: the UPDATE's row lock plus `balance >= $2` means concurrent
 * spins can never both pass a stale balance check. Runs inside the caller's transaction so the
 * ledger row and the balance change commit together.
 */
export const debit = async (ctx: Context, { userId, amount, refType, refId }: { userId: string, amount: number, refType: string, refId: string | number }): Promise<number> => {
  const { rows } = await ctx.db.query<{ balance: number }>(
    `UPDATE wallets SET balance = balance - $2, updated_at = now()
     WHERE user_id = $1 AND balance >= $2 RETURNING balance`,
    [userId, amount]
  )
  if (!rows.length) throw errors.unprocessable('INSUFFICIENT_FUNDS', 'Not enough credits for this spin')
  await writeLedger(ctx, { userId, kind: 'bet', amount: -amount, balanceAfter: rows[0].balance, refType, refId })
  return rows[0].balance
}

/** Credit. The ledger's unique (kind, ref_type, ref_id) key aborts the transaction on a double pay. */
export const credit = async (ctx: Context, { userId, amount, kind, refType, refId }: { userId: string, amount: number, kind: LedgerKind, refType: string, refId: string | number }): Promise<number> => {
  const { rows } = await ctx.db.query<{ balance: number }>(
    'UPDATE wallets SET balance = balance + $2, updated_at = now() WHERE user_id = $1 RETURNING balance',
    [userId, amount]
  )
  if (!rows.length) throw errors.notFound('WALLET_NOT_FOUND', 'Wallet not found')
  if (amount > 0) await writeLedger(ctx, { userId, kind, amount, balanceAfter: rows[0].balance, refType, refId })
  return rows[0].balance
}

export const getBalance = async (ctx: Context, userId: string): Promise<number> => {
  const { rows } = await ctx.db.query<{ balance: number }>('SELECT balance FROM wallets WHERE user_id = $1', [userId])
  if (!rows.length) throw errors.notFound('WALLET_NOT_FOUND', 'Wallet not found')
  return rows[0].balance
}
