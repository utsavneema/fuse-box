import { MODEL, payoutFor, verifySpin } from '@fuse-box/slot-math'
import type { SpinVerification } from '@fuse-box/slot-math'
import type { Spin } from '../api/types.ts'

export type VerifiedSpin = SpinVerification & { payoutOk: boolean, gridOk: boolean, unsupported?: undefined, error?: undefined, message?: undefined }

export type StoredSpinCheck =
  | { unsupported: true, message: string, error?: undefined, valid?: undefined }
  | { error: string, unsupported?: undefined, message?: undefined, valid?: undefined }
  | VerifiedSpin

const sameGrid = (a: unknown, b: unknown): boolean => JSON.stringify(a) === JSON.stringify(b)

/**
 * Re-runs a stored spin with the same code the server uses. verifySpin only compares multipliers,
 * so the credited amount is checked separately against payoutFor(stake, multiplier).
 */
export function verifyStoredSpin (spin: Spin): StoredSpinCheck {
  if (spin.modelVersion && spin.modelVersion !== MODEL.version) {
    return { unsupported: true, message: `This page verifies ${MODEL.version}; the spin used ${spin.modelVersion}.` }
  }
  try {
    const r = verifySpin({
      serverSeed: spin.serverSeed as string,
      serverSeedHash: spin.serverSeedHash,
      clientSeed: spin.clientSeed,
      nonce: Number(spin.nonce),
      stops: spin.stops,
      totalMultiplier: Number(spin.totalMultiplier)
    })
    const payoutOk = r.payOk && payoutFor(spin.amount, r.computed.totalMultiplier) === Number(spin.payout)
    const gridOk = sameGrid(r.computed.grid, spin.grid)
    return { ...r, payoutOk, gridOk, valid: r.hashOk && r.stopsOk && payoutOk && gridOk }
  } catch (err) {
    return { error: (err as Error).message || 'Verification failed to run.' }
  }
}

export interface VerifierForm {
  serverSeed: string
  serverSeedHash: string
  clientSeed: string
  nonce: string
  stops: string
  totalMultiplier: string
}

export const verifierPrefill = (spin: Spin): VerifierForm => ({
  serverSeed: spin.serverSeed || '',
  serverSeedHash: spin.serverSeedHash || '',
  clientSeed: spin.clientSeed || '',
  nonce: String(spin.nonce ?? ''),
  stops: Array.isArray(spin.stops) ? spin.stops.join(',') : '',
  totalMultiplier: String(spin.totalMultiplier ?? '')
})
