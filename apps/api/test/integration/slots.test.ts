import { beforeEach, describe, expect, it } from 'vitest'
import { gridFromStops, MODEL, spin, verifySpin } from '@fuse-box/slot-math'
import { withTransaction } from '#src/libs/db.ts'
import { createContext } from '#src/libs/context.ts'
import { debit } from '#src/helpers/wallet.helpers.ts'
import { api, auth, createPlayer, ledgerMismatches, resetDatabase } from '../helpers.ts'
import type { TestUser } from '../helpers.ts'

beforeEach(resetDatabase)

const spinOnce = (user: TestUser, amount = 1000) => api().post('/api/v1/slots/spins').set(auth(user)).send({ amount })

describe('spins', () => {
  it('settle exactly as the shared engine says, and the ledger always equals the balance', async () => {
    const user = await createPlayer('gina')
    let expected = 100000
    for (let i = 0; i < 25; i++) {
      const res = await spinOnce(user)
      expect(res.status).toBe(201)
      const { spin: s, balance } = res.body
      expect(s.nonce).toBe(i)
      expect(s.grid).toEqual(gridFromStops(s.stops))
      expect(s.payout).toBe(1000 * s.totalMultiplier)
      expect(s.wins.reduce((sum: number, w: { payout: number }) => sum + w.payout, 0)).toBe(s.payout)
      expected += s.payout - 1000
      expect(balance).toBe(expected)
    }
    expect(await ledgerMismatches()).toEqual([])
  })

  it('withhold the server seed until rotation, then every spin verifies in the shared code', async () => {
    const user = await createPlayer('hank')
    const before = await api().get('/api/v1/slots/seed').set(auth(user))
    const spins = []
    for (let i = 0; i < 5; i++) spins.push((await spinOnce(user, 200)).body.spin)
    expect(spins.every((s) => s.serverSeed === null)).toBe(true)

    const rotated = await api().post('/api/v1/slots/seed/rotate').set(auth(user)).send({ clientSeed: 'my-own-seed' })
    expect(rotated.body.revealed.serverSeedHash).toBe(before.body.serverSeedHash)
    expect(rotated.body.revealed.lastNonce).toBe(4)
    expect(rotated.body.current).toMatchObject({ clientSeed: 'my-own-seed', nonce: 0 })

    const history = await api().get('/api/v1/slots/spins?limit=10').set(auth(user))
    for (const s of history.body.spins) {
      expect(verifySpin(s).valid).toBe(true)
      expect(spin(s.serverSeed, s.clientSeed, s.nonce).stops).toEqual(s.stops)
    }
    // A fresh spin uses the new client seed and starts again at nonce 0.
    expect((await spinOnce(user, 200)).body.spin).toMatchObject({ clientSeed: 'my-own-seed', nonce: 0, serverSeed: null })
  })

  it('validate input before touching the wallet', async () => {
    const user = await createPlayer('ivy')
    expect((await api().post('/api/v1/slots/spins').set(auth(user)).send({ amount: '10' })).status).toBe(400)
    expect((await api().post('/api/v1/slots/spins').set(auth(user)).send({ amount: 100, lines: 5 })).status).toBe(400)
    expect((await spinOnce(user, 50)).body.error.code).toBe('BET_OUT_OF_RANGE')
    expect((await spinOnce(user, 20001)).body.error.code).toBe('BET_OUT_OF_RANGE')
    expect((await api().get('/api/v1/wallet').set(auth(user))).body.balance).toBe(100000)
  })

  it('refuse a spin the balance cannot cover', async () => {
    const user = await createPlayer('jack', { balance: 500 })
    const res = await spinOnce(user, 1000)
    expect(res.status).toBe(422)
    expect(res.body.error.code).toBe('INSUFFICIENT_FUNDS')
  })

  it('require a login', async () => {
    expect((await api().post('/api/v1/slots/spins').send({ amount: 100 })).status).toBe(401)
  })
})

describe('concurrency', () => {
  it('parallel spins never reuse a nonce or overdraw', async () => {
    const user = await createPlayer('kate', { balance: 4000 })
    const results = await Promise.all(Array.from({ length: 15 }, () => spinOnce(user, 1000)))
    const nonces = results.filter((r) => r.status === 201).map((r) => r.body.spin.nonce)
    expect(new Set(nonces).size).toBe(nonces.length)
    expect(results.every((r) => r.status === 201 || r.body.error.code === 'INSUFFICIENT_FUNDS')).toBe(true)
    expect(await ledgerMismatches()).toEqual([])
  })

  it('20 simultaneous 10.00 debits against 50.00 succeed exactly 5 times', async () => {
    const user = await createPlayer('liam', { balance: 5000 })
    const results = await Promise.allSettled(Array.from({ length: 20 }, (_, i) =>
      withTransaction(createContext(), (ctx) => debit(ctx, { userId: user.id, amount: 1000, refType: 'test', refId: `c-${i}` }))))
    expect(results.filter((r) => r.status === 'fulfilled')).toHaveLength(5)
    expect(await ledgerMismatches()).toEqual([])
  })
})

describe('model endpoint', () => {
  it('publishes the full model and the exact par-sheet numbers', async () => {
    const res = await api().get('/api/v1/slots/model')
    expect(res.status).toBe(200)
    expect(res.body.model.reels).toEqual(MODEL.reels)
    expect(res.body.stats).toMatchObject({ combinations: 27000, totalReturn: 25935, maxMultiplier: 124 })
    expect(res.body.settings).toEqual({ enabled: true, minBet: 100, maxBet: 20000 })
  })
})
