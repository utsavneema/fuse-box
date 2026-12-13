// Money is integer minor units (100 = 1.00). BigInt keeps large stakes exact.
const SCALE = 10000
export const payoutFor = (amount: number, multiplier: number): number =>
  Number((BigInt(amount) * BigInt(Math.round(multiplier * SCALE))) / BigInt(SCALE))
