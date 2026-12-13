import { errors } from '#src/errors/app.error.ts'
import type { Context } from '#src/libs/context.ts'
import type { SettingsRow } from '#src/db/rows.ts'

export interface Settings {
  enabled: boolean
  minBet: number
  maxBet: number
}

export const toSettings = (row: SettingsRow): Settings => ({ enabled: row.enabled, minBet: row.min_bet, maxBet: row.max_bet })

// One indexed single-row read; cheap enough that a cache would only add invalidation risk.
export const getSettings = async (ctx: Context): Promise<Settings> => {
  const { rows } = await ctx.db.query<SettingsRow>('SELECT * FROM settings WHERE id')
  if (!rows.length) throw errors.notFound('SETTINGS_NOT_FOUND', 'Game settings are missing — run the seed')
  return toSettings(rows[0])
}

export const assertSpinAllowed = (settings: Settings, amount: number): void => {
  if (!settings.enabled) throw errors.conflict('GAME_DISABLED', 'Fuse Box is switched off right now')
  if (amount < settings.minBet || amount > settings.maxBet) {
    throw errors.unprocessable('BET_OUT_OF_RANGE', `Bet must be between ${(settings.minBet / 100).toFixed(2)} and ${(settings.maxBet / 100).toFixed(2)}`)
  }
}
