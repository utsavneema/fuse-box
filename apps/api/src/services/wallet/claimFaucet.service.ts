import { randomUUID } from 'node:crypto'
import { ServiceBase } from '#src/libs/serviceBase.ts'
import { errors } from '#src/errors/app.error.ts'
import { credit } from '#src/helpers/wallet.helpers.ts'

export const FAUCET_AMOUNT = 100000 // 1,000.00
export const FAUCET_THRESHOLD = 10000 // only when below 100.00
const COOLDOWN_SECONDS = 60

export class ClaimFaucetService extends ServiceBase<{ userId: string }, { balance: number, credited: number }> {
  static schema = { type: 'object', required: ['userId'], properties: { userId: { type: 'string', format: 'uuid' } }, additionalProperties: false }
  static transactional = true

  async run () {
    const { userId } = this.args
    const { rows } = await this.ctx.db.query<{ balance: number }>('SELECT balance FROM wallets WHERE user_id = $1 FOR UPDATE', [userId])
    if (rows[0].balance >= FAUCET_THRESHOLD) {
      throw errors.conflict('FAUCET_NOT_NEEDED', 'The faucet is only available when your balance is below 100.00')
    }
    // Conditional UPDATE = atomic cooldown check without Redis: only one concurrent claim can win it.
    const now = this.ctx.now().toISOString()
    const claimed = await this.ctx.db.query(
      `UPDATE users SET last_faucet_at = $2
       WHERE id = $1 AND (last_faucet_at IS NULL OR last_faucet_at <= $2::timestamptz - make_interval(secs => $3))`,
      [userId, now, COOLDOWN_SECONDS]
    )
    if (!claimed.rowCount) throw errors.tooMany('FAUCET_COOLDOWN', 'You can use the faucet once a minute')

    const balance = await credit(this.ctx, { userId, amount: FAUCET_AMOUNT, kind: 'faucet', refType: 'faucet', refId: randomUUID() })
    return { balance, credited: FAUCET_AMOUNT }
  }
}
