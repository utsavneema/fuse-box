import { describe, expect, it } from 'vitest'
import { DEFAULTS, ReelEngine, hermite, mod, planLanding } from '../src/lib/reelEngine.ts'

// Drives the engine with explicit times instead of requestAnimationFrame.
const makeEngine = () => {
  const renders: Array<[number, number, boolean]> = []
  const stopped: number[] = []
  const engine = new ReelEngine({
    reelLength: 30,
    render: (i, offset, fast) => renders.push([i, offset, fast]),
    onReelStop: (i) => stopped.push(i),
    schedule: () => 0,
    cancel: () => {},
    now: () => 0
  })
  return { engine, renders, stopped }
}

describe('reel maths', () => {
  it('wraps negative positions onto the strip', () => {
    expect(mod(-1, 30)).toBe(29)
    expect(mod(61, 30)).toBe(1)
  })

  it('eases from 0 to 1', () => {
    expect(hermite(0, 2)).toBe(0)
    expect(hermite(1, 2)).toBe(1)
  })

  it('plans a landing on the requested stop without running backwards', () => {
    const plan = planLanding({ pos: -100, velocity: 36, duration: 1, stop: 7, reelLength: 30 })
    expect(mod(plan.target, 30)).toBe(7)
    expect(plan.m).toBeLessThanOrEqual(3)
  })
})

describe('ReelEngine', () => {
  it('jumps straight to stops when idle', async () => {
    const { engine, stopped } = makeEngine()
    const result = await engine.land([4, 17, 22])
    expect(result).toEqual({ cancelled: false })
    expect(engine.stops).toEqual([4, 17, 22])
    expect(stopped).toEqual([0, 1, 2])
  })

  it('spins, then lands every reel exactly on the server stops', async () => {
    const { engine, renders, stopped } = makeEngine()
    engine.setStops([15, 0, 0])
    engine.spin(0)
    expect(engine.busy).toBe(true)
    engine.tick(0.1)
    const landing = engine.land([3, 29, 11], 0.5)
    for (let t = 0.5; t < 4; t += 1 / 60) engine.tick(t)
    expect(await landing).toEqual({ cancelled: false })
    expect(engine.busy).toBe(false)
    expect(engine.stops).toEqual([3, 29, 11])
    expect(stopped).toEqual([0, 1, 2])
    expect(renders.some(([, , fast]) => fast)).toBe(true)
    const lastOffset = new Map(renders.map(([i, offset]) => [i, offset]))
    expect([0, 1, 2].map((i) => lastOffset.get(i))).toEqual([3, 29, 11])
  })

  it('stops the reels one after another', () => {
    const { engine, stopped } = makeEngine()
    engine.spin(0)
    void engine.land([1, 2, 3], 0.3)
    const firstStop = 0.3 + DEFAULTS.minLand + DEFAULTS.settle
    engine.tick(firstStop + 0.01)
    expect(stopped).toEqual([0])
    engine.tick(firstStop + DEFAULTS.stagger + 0.01)
    expect(stopped).toEqual([0, 1])
  })

  it('lands instantly with reduced motion', async () => {
    const { engine } = makeEngine()
    engine.setInstant(true)
    engine.spin(0)
    expect(engine.busy).toBe(true)
    expect(await engine.land([5, 6, 7])).toEqual({ cancelled: false })
    expect(engine.stops).toEqual([5, 6, 7])
  })

  it('cancels a pending landing on destroy', async () => {
    const { engine } = makeEngine()
    engine.spin(0)
    const landing = engine.land([1, 2, 3], 0.05)
    engine.destroy()
    expect(await landing).toEqual({ cancelled: true })
    expect(engine.busy).toBe(false)
  })
})
