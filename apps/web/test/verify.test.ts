import { describe, expect, it } from 'vitest'
import { payoutFor, randomHex, sha256Hex, spin } from '@fuse-box/slot-math'
import { verifierPrefill, verifyStoredSpin } from '../src/lib/verify.ts'
import type { Spin } from '../src/api/types.ts'

const storedSpin = (overrides: Partial<Spin> = {}): Spin => {
  const serverSeed = randomHex()
  const result = spin(serverSeed, 'player', 3)
  return {
    id: 1,
    amount: 200,
    stops: result.stops,
    grid: result.grid,
    wins: result.wins.map((w) => ({ ...w, payout: payoutFor(200, w.multiplier) })),
    totalMultiplier: result.totalMultiplier,
    payout: payoutFor(200, result.totalMultiplier),
    nonce: 3,
    clientSeed: 'player',
    serverSeedHash: sha256Hex(serverSeed),
    serverSeed,
    modelVersion: 'fusebox-v1',
    createdAt: '2026-12-11T10:00:00.000Z',
    ...overrides
  }
}

describe('verifyStoredSpin', () => {
  it('accepts a spin that follows from its revealed seed', () => {
    const result = verifyStoredSpin(storedSpin())
    expect(result.valid).toBe(true)
  })

  it('catches a wrong payout, grid or nonce', () => {
    const s = storedSpin()
    expect(verifyStoredSpin({ ...s, payout: s.payout + 1 }).valid).toBe(false)
    expect(verifyStoredSpin({ ...s, nonce: 4 }).valid).toBe(false)
    const grid = s.grid.map((reel) => [...reel])
    grid[0][0] = grid[0][0] === 'FUSE' ? 'SPARK' : 'FUSE'
    expect(verifyStoredSpin({ ...s, grid }).valid).toBe(false)
  })

  it('refuses spins from another model version', () => {
    expect(verifyStoredSpin(storedSpin({ modelVersion: 'fusebox-v2' }))).toMatchObject({ unsupported: true })
  })
})

describe('verifierPrefill', () => {
  it('turns a spin into verifier form fields', () => {
    const s = storedSpin({ stops: [4, 17, 22], totalMultiplier: 5 })
    expect(verifierPrefill(s)).toMatchObject({ clientSeed: 'player', nonce: '3', stops: '4,17,22', totalMultiplier: '5' })
  })
})
