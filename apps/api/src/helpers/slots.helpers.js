import { analyzeModel, gridFromStops, MODEL, randomHex, sha256Hex } from '@fuse-box/slot-math'

// The par sheet is exact and immutable for a model version: compute it once at boot (~27k combos).
const analysis = analyzeModel(MODEL)
export const MODEL_STATS = Object.freeze({
  rtp: analysis.rtp,
  totalReturn: analysis.totalReturn,
  combinations: analysis.combinations,
  hitFrequency: analysis.hitFrequency,
  profitableFrequency: analysis.profitableFrequency,
  standardDeviation: analysis.standardDeviation,
  maxMultiplier: analysis.maxMultiplier
})

export const createSlotSeed = async (ctx, userId, clientSeed = randomHex(8)) => {
  const serverSeed = randomHex(32)
  const { rows } = await ctx.db.query(
    `INSERT INTO slot_seeds (user_id, server_seed, server_seed_hash, client_seed)
     VALUES ($1, $2, $3, $4) RETURNING *`,
    [userId, serverSeed, sha256Hex(serverSeed), clientSeed]
  )
  return rows[0]
}

/** Active seed, row-locked so concurrent spins by one player get distinct nonces. */
export const lockActiveSeed = async (ctx, userId) => {
  const { rows } = await ctx.db.query('SELECT * FROM slot_seeds WHERE user_id = $1 AND active FOR UPDATE', [userId])
  return rows[0] ?? createSlotSeed(ctx, userId)
}

/** Row (spin joined with its seed) → API shape. The server seed appears only once revealed. */
export const toSpin = (row) => ({
  id: row.id,
  amount: row.amount,
  stops: row.stops,
  grid: gridFromStops(row.stops),
  wins: row.wins,
  totalMultiplier: row.total_multiplier,
  payout: row.payout,
  nonce: row.nonce,
  clientSeed: row.client_seed,
  serverSeedHash: row.server_seed_hash,
  serverSeed: row.revealed_server_seed ?? null,
  modelVersion: row.model_version,
  createdAt: row.created_at
})
