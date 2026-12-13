import { SYMBOLS } from '@fuse-box/slot-math'
import type { SchemaObject } from 'ajv'
import { arrayOf, clientSeed, emptyBody, hex64, isoDate, money, object, paginationQuery, stake } from '#src/schemas/common.schema.ts'

const symbolId = { type: 'string', enum: SYMBOLS.map((s) => s.id) }
const triple = (items: SchemaObject): SchemaObject => arrayOf(items, { minItems: 3, maxItems: 3 })

const win = object({ line: { type: 'integer' }, symbol: symbolId, multiplier: { type: 'number' }, wilds: { type: 'integer' }, payout: money })

export const spin = object({
  id: { type: 'integer' },
  amount: money,
  stops: triple({ type: 'integer', minimum: 0 }),
  grid: triple(triple(symbolId)),
  wins: arrayOf(win),
  totalMultiplier: { type: 'number' },
  payout: money,
  nonce: { type: 'integer' },
  clientSeed: { type: 'string' },
  serverSeedHash: hex64,
  serverSeed: { type: ['string', 'null'] },
  modelVersion: { type: 'string' },
  createdAt: isoDate
})

const settings = object({ enabled: { type: 'boolean' }, minBet: money, maxBet: money })
const currentSeed = object({ serverSeedHash: hex64, clientSeed: { type: 'string' }, nonce: { type: 'integer' } })

export const slotsSchemas = {
  model: {
    response: object({
      model: object({
        version: { type: 'string' },
        rows: { type: 'integer' },
        symbols: arrayOf(object({ id: symbolId, name: { type: 'string' }, wild: { type: 'boolean' } })),
        wild: symbolId,
        paytable: object(Object.fromEntries(SYMBOLS.map((s) => [s.id, { type: 'number' }]))),
        paylines: arrayOf(object({ id: { type: 'integer' }, name: { type: 'string' }, rows: triple({ type: 'integer' }) })),
        reels: arrayOf(arrayOf(symbolId))
      }),
      stats: object({
        rtp: { type: 'number' },
        totalReturn: { type: 'number' },
        combinations: { type: 'integer' },
        hitFrequency: { type: 'number' },
        profitableFrequency: { type: 'number' },
        standardDeviation: { type: 'number' },
        maxMultiplier: { type: 'number' }
      }),
      settings
    })
  },
  spin: { request: { body: object({ amount: stake }) }, response: object({ spin, balance: money }) },
  listSpins: { request: { query: paginationQuery }, response: object({ spins: arrayOf(spin), nextBeforeId: { type: ['integer', 'null'] } }) },
  seed: { response: currentSeed },
  rotateSeed: {
    request: { body: object({ clientSeed }, []) },
    response: object({
      revealed: object({ serverSeed: hex64, serverSeedHash: hex64, clientSeed: { type: 'string' }, lastNonce: { type: 'integer' } }),
      current: currentSeed
    })
  },
  emptyBody,
  settings
}
