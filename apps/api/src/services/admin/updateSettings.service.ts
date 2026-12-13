import { ServiceBase } from '#src/libs/serviceBase.ts'
import { errors } from '#src/errors/app.error.ts'
import { toSettings } from '#src/helpers/settings.helpers.ts'
import type { Settings } from '#src/helpers/settings.helpers.ts'
import type { SettingsRow } from '#src/db/rows.ts'

export class UpdateSettingsService extends ServiceBase<Partial<Settings>, { settings: Settings }> {
  static schema = {
    type: 'object',
    minProperties: 1,
    properties: { enabled: { type: 'boolean' }, minBet: { type: 'integer', minimum: 1 }, maxBet: { type: 'integer', minimum: 1 } },
    additionalProperties: false
  }

  static transactional = true

  async run () {
    const { rows } = await this.ctx.db.query<SettingsRow>('SELECT * FROM settings WHERE id FOR UPDATE')
    const next = { ...toSettings(rows[0]), ...this.args }
    if (next.minBet > next.maxBet) throw errors.unprocessable('INVALID_BET_LIMITS', 'minBet cannot be greater than maxBet')
    const { rows: updated } = await this.ctx.db.query<SettingsRow>(
      'UPDATE settings SET enabled = $1, min_bet = $2, max_bet = $3, updated_at = now() WHERE id RETURNING *',
      [next.enabled, next.minBet, next.maxBet]
    )
    return { settings: toSettings(updated[0]) }
  }
}
