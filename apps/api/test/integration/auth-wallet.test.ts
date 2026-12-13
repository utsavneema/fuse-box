import { beforeEach, describe, expect, it } from 'vitest'
import { pool } from '#src/libs/db.ts'
import { api, auth, createPlayer, resetDatabase, setBalance } from '../helpers.ts'

beforeEach(resetDatabase)

describe('auth', () => {
  it('registers with demo credits and never returns the password hash', async () => {
    const res = await api().post('/api/v1/auth/register').send({ username: 'Carol', password: 'password123' })
    expect(res.status).toBe(201)
    expect(res.body.user).toMatchObject({ username: 'carol', role: 'player' })
    expect(JSON.stringify(res.body)).not.toMatch(/hash/i)
    const me = await api().get('/api/v1/auth/me').set({ authorization: `Bearer ${res.body.token}` })
    expect(me.body.balance).toBe(100000)
  })

  it('rejects unknown fields so nobody can self-assign admin, and lists every problem', async () => {
    const role = await api().post('/api/v1/auth/register').send({ username: 'mallory', password: 'password123', role: 'admin' })
    expect(role.status).toBe(400)
    expect(role.body.error.details).toContainEqual({ location: 'body', path: '/', message: 'unknown field "role"' })
    const both = await api().post('/api/v1/auth/register').send({ username: 'x', password: 'short' })
    expect(both.body.error.details.map((d: { path: string }) => d.path).sort()).toEqual(['/password', '/username'])
  })

  it('refuses bad credentials with one generic message', async () => {
    await createPlayer('erin')
    const bad = await api().post('/api/v1/auth/login').send({ username: 'erin', password: 'wrong-password' })
    const ghost = await api().post('/api/v1/auth/login').send({ username: 'nobody', password: 'wrong-password' })
    expect(bad.status).toBe(401)
    expect(ghost.body.error.message).toBe(bad.body.error.message)
  })
})

describe('faucet', () => {
  it('only tops up a low balance, once a minute', async () => {
    const rich = await createPlayer('rich')
    expect((await api().post('/api/v1/wallet/faucet').set(auth(rich)).send({})).body.error.code).toBe('FAUCET_NOT_NEEDED')

    const broke = await createPlayer('broke', { balance: 50 })
    const first = await api().post('/api/v1/wallet/faucet').set(auth(broke)).send({})
    expect(first.body).toEqual({ balance: 100050, credited: 100000 })

    await setBalance(broke.id, 0)
    expect((await api().post('/api/v1/wallet/faucet').set(auth(broke)).send({})).status).toBe(429)

    await pool.query("UPDATE users SET last_faucet_at = now() - interval '61 seconds' WHERE id = $1", [broke.id])
    expect((await api().post('/api/v1/wallet/faucet').set(auth(broke)).send({})).status).toBe(200)
  })

  it('paginates the ledger with a keyset cursor', async () => {
    const user = await createPlayer('page')
    for (let i = 0; i < 3; i++) await api().post('/api/v1/slots/spins').set(auth(user)).send({ amount: 100 })
    const first = await api().get('/api/v1/wallet/ledger?limit=2').set(auth(user))
    expect(first.body.entries).toHaveLength(2)
    const next = await api().get(`/api/v1/wallet/ledger?limit=2&beforeId=${first.body.nextBeforeId}`).set(auth(user))
    expect(next.body.entries[0].id).toBeLessThan(first.body.entries[1].id)
    expect((await api().get('/api/v1/wallet/ledger?limit=500').set(auth(user))).status).toBe(400)
  })
})
