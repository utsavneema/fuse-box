import { describe, expect, it } from 'vitest'
import { createHash } from 'node:crypto'
import { randomHex, sha256Hex, spin, spinStops, verifySpin, payoutFor } from '../src/index.ts'

describe('provably-fair stops', () => {
  it('are deterministic per (serverSeed, clientSeed, nonce) and in range', () => {
    const server = randomHex()
    expect(spinStops(server, 'c', 1)).toEqual(spinStops(server, 'c', 1))
    for (let n = 0; n < 500; n++) for (const s of spinStops(server, 'c', n)) expect(s >= 0 && s < 30).toBe(true)
  })

  it('land uniformly on every stop (60k spins)', () => {
    const server = randomHex()
    const counts = Array.from({ length: 3 }, () => new Array<number>(30).fill(0))
    for (let n = 0; n < 60000; n++) spinStops(server, 'c', n).forEach((s, i) => counts[i][s]++)
    for (const reel of counts) for (const c of reel) expect(Math.abs(c - 2000)).toBeLessThan(250)
  })

  it('uses standard sha256 for the commitment', () => {
    expect(sha256Hex('abc')).toBe(createHash('sha256').update('abc').digest('hex'))
  })

  it('verifies a spin and catches tampering', () => {
    const serverSeed = randomHex()
    const result = spin(serverSeed, 'lucky', 4)
    const record = { serverSeed, serverSeedHash: sha256Hex(serverSeed), clientSeed: 'lucky', nonce: 4, stops: result.stops, totalMultiplier: result.totalMultiplier }
    expect(verifySpin(record).valid).toBe(true)
    expect(verifySpin({ ...record, nonce: 5 }).valid).toBe(false)
    expect(verifySpin({ ...record, serverSeedHash: sha256Hex('x') }).hashOk).toBe(false)
  })

  it('realised RTP converges on the exact value (200k spins)', () => {
    const server = randomHex()
    let returned = 0
    for (let n = 0; n < 200000; n++) returned += spin(server, 'c', n).totalMultiplier
    expect(Math.abs(returned / 200000 - 0.960556)).toBeLessThan(0.03)
  })
})

describe('payoutFor', () => {
  it('is exact in minor units', () => {
    expect(payoutFor(1000, 124)).toBe(124000)
    expect(payoutFor(333, 2)).toBe(666)
  })
})
