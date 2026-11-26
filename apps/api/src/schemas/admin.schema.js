import { money, object, stake } from '#src/schemas/common.schema.js'
import { slotsSchemas } from '#src/schemas/slots.schema.js'

export const adminSchemas = {
  getSettings: { response: object({ settings: slotsSchemas.settings }) },
  updateSettings: {
    request: { body: { ...object({ enabled: { type: 'boolean' }, minBet: stake, maxBet: stake }, []), minProperties: 1 } },
    response: object({ settings: slotsSchemas.settings })
  },
  stats: {
    response: object({
      spins: { type: 'integer' },
      players: { type: 'integer' },
      wagered: money,
      paidOut: money,
      actualRtp: { type: ['number', 'null'] },
      theoreticalRtp: { type: 'number' },
      hitRate: { type: ['number', 'null'] },
      biggestWin: { ...object({ username: { type: 'string' }, multiplier: { type: 'number' }, payout: money }), type: ['object', 'null'] }
    })
  }
}
