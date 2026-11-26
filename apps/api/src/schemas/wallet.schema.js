import { arrayOf, isoDate, money, object, paginationQuery } from '#src/schemas/common.schema.js'

const entry = object({
  id: { type: 'integer' },
  kind: { type: 'string', enum: ['signup_bonus', 'faucet', 'bet', 'win'] },
  amount: { type: 'integer' },
  balanceAfter: money,
  refType: { type: 'string' },
  refId: { type: 'string' },
  createdAt: isoDate
})

export const walletSchemas = {
  balance: { response: object({ balance: money }) },
  ledger: { request: { query: paginationQuery }, response: object({ entries: arrayOf(entry), nextBeforeId: { type: ['integer', 'null'] } }) },
  faucet: { request: { body: object({}) }, response: object({ balance: money, credited: money }) }
}
