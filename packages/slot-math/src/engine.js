import { hmacSha256Hex, sha256Hex, unitFromHex } from './hash.js'
import { MODEL } from './model.js'

/**
 * Provably-fair reel stops. Reel i stops at floor(r_i * reelLength) where
 * r_i = first 52 bits of HMAC_SHA256(serverSeed, "clientSeed:nonce:i").
 */
export const spinStops = (serverSeed, clientSeed, nonce, model = MODEL) =>
  model.reels.map((reel, i) => Math.floor(unitFromHex(hmacSha256Hex(serverSeed, `${clientSeed}:${nonce}:${i}`)) * reel.length))

/** grid[reel][row]: the stop symbol sits in the top row, the next two strip positions below it. */
export const gridFromStops = (stops, model = MODEL) =>
  model.reels.map((reel, i) => Array.from({ length: model.rows }, (_, row) => reel[(stops[i] + row) % reel.length]))

/** Three of a kind with wild substitution. All wilds pay the wild's own line pay. */
export const evaluateLine = (symbols, model = MODEL) => {
  if (symbols.every((s) => s === model.wild)) return { symbol: model.wild, multiplier: model.paytable[model.wild] }
  const target = symbols.find((s) => s !== model.wild)
  if (symbols.every((s) => s === target || s === model.wild)) return { symbol: target, multiplier: model.paytable[target] }
  return null
}

export const evaluateGrid = (grid, model = MODEL) => {
  const wins = []
  for (const line of model.paylines) {
    const symbols = line.rows.map((row, reel) => grid[reel][row])
    const win = evaluateLine(symbols, model)
    if (win) wins.push({ line: line.id, symbol: win.symbol, multiplier: win.multiplier, wilds: symbols.filter((s) => s === model.wild).length })
  }
  return { wins, totalMultiplier: wins.reduce((sum, w) => sum + w.multiplier, 0) }
}

export const spin = (serverSeed, clientSeed, nonce, model = MODEL) => {
  const stops = spinStops(serverSeed, clientSeed, nonce, model)
  const grid = gridFromStops(stops, model)
  return { stops, grid, ...evaluateGrid(grid, model) }
}

export const verifySpin = ({ serverSeed, serverSeedHash, clientSeed, nonce, stops, totalMultiplier }, model = MODEL) => {
  const result = spin(serverSeed, clientSeed, nonce, model)
  const hashOk = sha256Hex(serverSeed) === serverSeedHash
  const stopsOk = result.stops.every((s, i) => s === stops[i])
  const payOk = result.totalMultiplier === totalMultiplier
  return { hashOk, stopsOk, payOk, valid: hashOk && stopsOk && payOk, computed: result }
}
