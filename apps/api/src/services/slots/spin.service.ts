import { MODEL_VERSION, payoutFor, spin } from '@fuse-box/slot-math'
import { ServiceBase } from '#src/libs/serviceBase.ts'
import { assertSpinAllowed, getSettings } from '#src/helpers/settings.helpers.ts'
import { credit, debit } from '#src/helpers/wallet.helpers.ts'
import { lockActiveSeed, toSpin } from '#src/helpers/slots.helpers.ts'
import type { Spin } from '#src/helpers/slots.helpers.ts'
import type { SpinRow } from '#src/db/rows.ts'

export class SpinService extends ServiceBase<{ userId: string, amount: number }, { spin: Spin, balance: number }> {
  static schema = {
    type: 'object',
    required: ['userId', 'amount'],
    properties: { userId: { type: 'string', format: 'uuid' }, amount: { type: 'integer', minimum: 1 } },
    additionalProperties: false
  }

  static transactional = true

  async run () {
    const { userId, amount } = this.args
    assertSpinAllowed(await getSettings(this.ctx), amount)

    // The seed row lock serialises this player's spins: each nonce is consumed exactly once.
    const seed = await lockActiveSeed(this.ctx, userId)
    const nonce = seed.nonce
    const result = spin(seed.server_seed, seed.client_seed, nonce)
    const payout = payoutFor(amount, result.totalMultiplier)
    const wins = result.wins.map((w) => ({ ...w, payout: payoutFor(amount, w.multiplier) }))

    await this.ctx.db.query('UPDATE slot_seeds SET nonce = nonce + 1 WHERE id = $1', [seed.id])
    const { rows } = await this.ctx.db.query<SpinRow>(
      `INSERT INTO spins (user_id, seed_id, nonce, amount, stops, wins, total_multiplier, payout, model_version)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *`,
      [userId, seed.id, nonce, amount, result.stops, JSON.stringify(wins), result.totalMultiplier, payout, MODEL_VERSION]
    )
    const row = rows[0]

    let balance = await debit(this.ctx, { userId, amount, refType: 'spin', refId: row.id })
    if (payout > 0) balance = await credit(this.ctx, { userId, amount: payout, kind: 'win', refType: 'spin', refId: row.id })

    return { spin: toSpin({ ...row, client_seed: seed.client_seed, server_seed_hash: seed.server_seed_hash }), balance }
  }
}
