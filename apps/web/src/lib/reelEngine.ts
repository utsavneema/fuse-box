/**
 * Reel motion, independent of React and the DOM so it can be tested headless.
 *
 * A reel's position `pos` is measured in cells; the visible top row shows strip index
 * mod(pos, reelLength). Spinning moves pos downwards (symbols fall), and a landing always ends with
 * pos set to the exact integer stop, so where a reel comes to rest never depends on float drift
 * or on the shape of the easing curve.
 *
 * All motion is a function of absolute time, so dropped frames or a backgrounded tab only skip
 * frames; they never change where a reel ends up.
 */

export interface ReelOptions {
  speed: number
  spinUp: number
  minLand: number
  minTotal: number
  stagger: number
  overshoot: number
  settle: number
  blurAbove: number
}

export const DEFAULTS: Readonly<ReelOptions> = Object.freeze({
  speed: 36, // cells per second at full spin
  spinUp: 0.22, // seconds to reach full speed
  minLand: 1.0, // seconds from receiving the result to the first reel stopping
  minTotal: 1.15, // seconds from pressing spin to the first reel stopping
  stagger: 0.25, // seconds between consecutive reel stops
  overshoot: 0.16, // cells a reel slides past its stop before settling back
  settle: 0.18, // seconds to settle back onto the stop
  blurAbove: 14 // cells per second above which the strip is drawn motion-blurred
})

export const mod = (x: number, n: number): number => ((x % n) + n) % n

// Cubic Hermite from (0, 0) leaving with slope m to (1, 1) arriving with slope 0.
// For 0 <= m <= 3 it is monotonic, so a landing reel never visibly runs backwards.
export const hermite = (x: number, m: number): number => m * (x * x * x - 2 * x * x + x) + (-2 * x * x * x + 3 * x * x)
export const hermiteSlope = (x: number, m: number): number => m * (3 * x * x - 4 * x + 1) + (-6 * x * x + 6 * x)

const easeOutQuad = (y: number): number => 1 - (1 - y) * (1 - y)

export interface LandingInput {
  pos: number
  velocity: number
  duration: number
  stop: number
  reelLength: number
  overshoot?: number
}

export interface Landing {
  from: number
  target: number
  distance: number
  m: number
}

/**
 * Picks where a reel moving at `velocity` should come to rest so that it lands on `stop` after
 * exactly `duration` seconds. The resting position k must be ≡ stop (mod reelLength); taking the
 * nearest k that is at least velocity·duration/3 away keeps the curve's start slope m <= 3, i.e.
 * no reversal, while matching the reel's current speed at the hand-off.
 */
export function planLanding ({ pos, velocity, duration, stop, reelLength, overshoot = 0 }: LandingInput): Landing {
  const minDistance = (velocity * duration) / 3
  const kMax = pos - minDistance
  const target = stop + reelLength * Math.floor((kMax - stop) / reelLength)
  const distance = pos - target + overshoot
  const m = distance > 0 ? (velocity * duration) / distance : 0
  return { from: pos, target, distance, m }
}

export type EngineMode = 'idle' | 'spin' | 'land'

export interface LandResult {
  cancelled: boolean
}

interface ReelState {
  pos: number
  velocity: number
  mode: EngineMode
  spinFrom: number
  stop: number
}

interface ReelPlan extends Landing {
  start: number
  duration: number
  stopAt: number
  stop: number
}

interface PendingLanding {
  stops: number[]
  resolve: (result: LandResult) => void
}

export interface ReelEngineInit {
  reelLength: number
  reels?: number
  options?: Partial<ReelOptions>
  render?: (i: number, offset: number, fast: boolean) => void
  onReelStop?: (i: number) => void
  schedule?: (cb: () => void) => number
  cancel?: (id: number) => void
  now?: () => number
}

export class ReelEngine {
  reelLength: number
  count: number
  opt: ReelOptions
  render: (i: number, offset: number, fast: boolean) => void
  onReelStop: (i: number) => void
  schedule: (cb: () => void) => number
  cancel: (id: number) => void
  now: () => number
  instant: boolean
  frame: number | null
  mode: EngineMode
  spinStart: number
  pending: PendingLanding | null
  plan: ReelPlan[] | null
  resolveLanding: ((result: LandResult) => void) | null | undefined
  reels: ReelState[]

  /**
   * render(i, offset, fast): draw reel i with its top visible cell at strip index `offset`.
   * onReelStop(i): reel i has come to rest.
   * schedule/cancel default to requestAnimationFrame; tests drive tick(seconds) directly.
   */
  constructor ({ reelLength, reels = 3, options = {}, render, onReelStop, schedule, cancel, now }: ReelEngineInit = {} as ReelEngineInit) {
    this.reelLength = reelLength
    this.count = reels
    this.opt = { ...DEFAULTS, ...options }
    this.render = render || (() => {})
    this.onReelStop = onReelStop || (() => {})
    this.schedule = schedule || ((cb) => globalThis.requestAnimationFrame(cb))
    this.cancel = cancel || ((id) => globalThis.cancelAnimationFrame(id))
    this.now = now || (() => globalThis.performance.now() / 1000)
    this.instant = false
    this.frame = null
    this.mode = 'idle' // idle | spin | land
    this.spinStart = 0
    this.pending = null // { stops, resolve } waiting for a plan
    this.plan = null // per-reel landing plans
    this.reels = Array.from({ length: reels }, () => ({ pos: 0, velocity: 0, mode: 'idle', spinFrom: 0, stop: 0 }))
  }

  setInstant (instant: boolean): void {
    this.instant = Boolean(instant)
  }

  /** Jump straight to these stops without animating (initial state, reduced motion). */
  setStops (stops: number[]): void {
    stops.forEach((stop, i) => {
      const reel = this.reels[i]
      reel.pos = mod(stop, this.reelLength)
      reel.stop = reel.pos
      reel.velocity = 0
      reel.mode = 'idle'
    })
    this.renderAll()
  }

  renderAll (): void {
    this.reels.forEach((reel, i) => this.render(i, mod(reel.pos, this.reelLength), Math.abs(reel.velocity) > this.opt.blurAbove))
  }

  get stops (): number[] {
    return this.reels.map((r) => r.stop)
  }

  get busy (): boolean {
    return this.mode !== 'idle'
  }

  /** Start every reel spinning at once. With reduced motion the reels hold still until land(). */
  spin (t: number = this.now()): void {
    if (this.mode !== 'idle') return
    this.mode = 'spin'
    this.spinStart = t
    this.plan = null
    this.reels.forEach((reel) => { reel.spinFrom = reel.pos; reel.mode = 'spin'; reel.velocity = 0 })
    if (!this.instant) this.loop()
  }

  /** Bring the reels to rest on `stops`. Resolves { cancelled } once the last reel has settled. */
  land (stops: number[], t: number = this.now()): Promise<LandResult> {
    return new Promise((resolve) => {
      if (this.pending) this.pending.resolve({ cancelled: true })
      this.pending = null
      if (this.instant || this.mode === 'idle') {
        this.mode = 'idle'
        this.plan = null
        this.setStops(stops)
        stops.forEach((_, i) => this.onReelStop(i))
        resolve({ cancelled: false })
        return
      }
      if (this.mode === 'land') {
        // Already committed to a landing; a second result cannot be honoured mid-flight.
        resolve({ cancelled: true })
        return
      }
      this.pending = { stops: stops.map((s) => mod(s, this.reelLength)), resolve }
      this.tick(t)
    })
  }

  spinPosition (reel: ReelState, t: number): { pos: number, velocity: number } {
    const { speed, spinUp } = this.opt
    const e = Math.max(0, t - this.spinStart)
    if (e < spinUp) return { pos: reel.spinFrom - (speed * e * e) / (2 * spinUp), velocity: (speed * e) / spinUp }
    return { pos: reel.spinFrom - (speed * spinUp) / 2 - speed * (e - spinUp), velocity: speed }
  }

  makePlan (t: number): void {
    const { minLand, minTotal, stagger, overshoot, speed } = this.opt
    const pending = this.pending as PendingLanding
    const firstStop = Math.max(t + minLand, this.spinStart + minTotal)
    this.plan = this.reels.map((reel, i) => {
      const { pos } = this.spinPosition(reel, t)
      const stopAt = firstStop + i * stagger
      const duration = stopAt - t
      const landing = planLanding({ pos, velocity: speed, duration, stop: pending.stops[i], reelLength: this.reelLength, overshoot })
      return { ...landing, start: t, duration, stopAt, stop: pending.stops[i] }
    })
    this.resolveLanding = pending.resolve
    this.pending = null
    this.mode = 'land'
  }

  /** Advance all reels to time t (seconds). Returns true while anything is still moving. */
  tick (t: number): boolean {
    if (this.mode === 'idle') return false
    if (this.mode === 'spin' && this.pending && t - this.spinStart >= this.opt.spinUp) this.makePlan(t)

    const { overshoot, settle } = this.opt
    let moving = 0
    this.reels.forEach((reel, i) => {
      if (reel.mode === 'idle') return
      if (this.mode === 'spin') {
        const s = this.spinPosition(reel, t)
        reel.pos = s.pos
        reel.velocity = s.velocity
        moving++
        return
      }
      const p = (this.plan as ReelPlan[])[i]
      const x = (t - p.start) / p.duration
      if (x < 1) {
        reel.pos = p.from - p.distance * hermite(x, p.m)
        reel.velocity = (p.distance / p.duration) * hermiteSlope(x, p.m)
        moving++
        return
      }
      const y = settle > 0 ? (t - p.stopAt) / settle : 1
      if (y < 1) {
        reel.pos = p.target - overshoot + overshoot * easeOutQuad(y)
        reel.velocity = 0
        moving++
        return
      }
      reel.pos = p.stop
      reel.stop = p.stop
      reel.velocity = 0
      reel.mode = 'idle'
      this.render(i, p.stop, false)
      this.onReelStop(i)
    })

    this.reels.forEach((reel, i) => {
      if (reel.mode !== 'idle') this.render(i, mod(reel.pos, this.reelLength), Math.abs(reel.velocity) > this.opt.blurAbove)
    })

    if (moving === 0 && this.mode === 'land') {
      this.mode = 'idle'
      this.plan = null
      const resolve = this.resolveLanding
      this.resolveLanding = null
      if (resolve) resolve({ cancelled: false })
      return false
    }
    return true
  }

  loop (): void {
    if (this.frame !== null) return
    const step = (): void => {
      this.frame = null
      if (this.tick(this.now())) this.frame = this.schedule(step)
    }
    this.frame = this.schedule(step)
  }

  destroy (): void {
    if (this.frame !== null) this.cancel(this.frame)
    this.frame = null
    if (this.pending) this.pending.resolve({ cancelled: true })
    if (this.resolveLanding) this.resolveLanding({ cancelled: true })
    this.pending = null
    this.resolveLanding = null
    this.mode = 'idle'
  }
}
