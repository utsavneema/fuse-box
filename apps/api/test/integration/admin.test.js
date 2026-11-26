import { beforeEach, describe, expect, it } from 'vitest'
import { api, auth, createPlayer, resetDatabase } from '../helpers.js'

beforeEach(resetDatabase)

describe('admin', () => {
  it('is closed to players and anonymous users', async () => {
    const player = await createPlayer('uma')
    expect((await api().get('/api/v1/admin/settings').set(auth(player))).status).toBe(403)
    expect((await api().get('/api/v1/admin/stats')).status).toBe(401)
  })

  it('switches the game off and changes limits, with cross-field validation', async () => {
    const admin = await createPlayer('boss', { role: 'admin' })
    const player = await createPlayer('vic')
    const off = await api().patch('/api/v1/admin/settings').set(auth(admin)).send({ enabled: false })
    expect(off.body.settings.enabled).toBe(false)
    expect((await api().post('/api/v1/slots/spins').set(auth(player)).send({ amount: 100 })).body.error.code).toBe('GAME_DISABLED')

    expect((await api().patch('/api/v1/admin/settings').set(auth(admin)).send({ minBet: 5000, maxBet: 1000 })).status).toBe(422)
    expect((await api().patch('/api/v1/admin/settings').set(auth(admin)).send({})).status).toBe(400)
    expect((await api().patch('/api/v1/admin/settings').set(auth(admin)).send({ maxBet: 'lots' })).status).toBe(400)
  })

  it('reports actual vs theoretical RTP', async () => {
    const admin = await createPlayer('boss', { role: 'admin' })
    const empty = await api().get('/api/v1/admin/stats').set(auth(admin))
    expect(empty.body).toMatchObject({ spins: 0, actualRtp: null, hitRate: null, biggestWin: null })
    expect(empty.body.theoreticalRtp).toBeCloseTo(0.960556, 6)

    const player = await createPlayer('wes')
    for (let i = 0; i < 10; i++) await api().post('/api/v1/slots/spins').set(auth(player)).send({ amount: 100 })
    const stats = await api().get('/api/v1/admin/stats').set(auth(admin))
    expect(stats.body).toMatchObject({ spins: 10, wagered: 1000, players: 1 })
  })
})
