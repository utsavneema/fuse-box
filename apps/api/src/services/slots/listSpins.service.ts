import { ServiceBase } from '#src/libs/serviceBase.ts'
import { toSpin } from '#src/helpers/slots.helpers.ts'
import type { Spin, SpinWithSeed } from '#src/helpers/slots.helpers.ts'

export class ListSpinsService extends ServiceBase<{ userId: string, limit?: number, beforeId?: number }, { spins: Spin[], nextBeforeId: number | null }> {
  static schema = {
    type: 'object',
    required: ['userId'],
    properties: {
      userId: { type: 'string', format: 'uuid' },
      limit: { type: 'integer', minimum: 1, maximum: 100, default: 20 },
      beforeId: { type: 'integer', minimum: 1 }
    },
    additionalProperties: false
  }

  async run () {
    const { userId, limit, beforeId } = this.args
    // The SQL itself withholds the server seed until that seed has been rotated out.
    const { rows } = await this.ctx.db.query<SpinWithSeed>(
      `SELECT s.*, k.client_seed, k.server_seed_hash,
              CASE WHEN k.revealed_at IS NOT NULL THEN k.server_seed END AS revealed_server_seed
       FROM spins s JOIN slot_seeds k ON k.id = s.seed_id
       WHERE s.user_id = $1 AND ($2::bigint IS NULL OR s.id < $2)
       ORDER BY s.id DESC LIMIT $3`,
      [userId, beforeId ?? null, limit]
    )
    return { spins: rows.map(toSpin), nextBeforeId: rows.length === limit ? rows[rows.length - 1].id : null }
  }
}
