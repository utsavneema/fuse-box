import { useCallback, useEffect, useMemo, useRef } from 'react'
import { ReelEngine } from '../lib/reelEngine.ts'
import type { LandResult } from '../lib/reelEngine.ts'

export interface ReelsControl {
  attach: Array<(el: HTMLDivElement | null) => void>
  spin: () => void
  land: (stops: number[]) => Promise<LandResult>
  setStops: (stops: number[]) => void
  currentStops: () => number[]
}

interface UseReelsOptions {
  reelLength: number
  reels?: number
  initialStops: number[]
  reducedMotion: boolean
  onReelStop?: (i: number) => void
}

/**
 * Owns the reel strips' transforms. React renders the strip cells once; only the engine writes
 * `transform`, so re-renders (win classes, count-ups) can never move a reel.
 */
export function useReels ({ reelLength, reels = 3, initialStops, reducedMotion, onReelStop }: UseReelsOptions): ReelsControl {
  const elements = useRef<Array<HTMLDivElement | null>>([])
  const engineRef = useRef<ReelEngine | null>(null)
  const stopsRef = useRef(initialStops)
  const onReelStopRef = useRef(onReelStop)
  useEffect(() => { onReelStopRef.current = onReelStop }, [onReelStop])

  const render = useCallback((i: number, offset: number, fast: boolean) => {
    const el = elements.current[i]
    if (!el) return
    // The exact strip index goes into a custom property and CSS turns it into a transform (as a
    // percentage of the strip's own height), so the reel stays aligned at any cell size and the
    // resting index can be read back from the DOM without float noise.
    el.style.setProperty('--offset', String(offset))
    el.classList.toggle('is-fast', fast)
  }, [])

  useEffect(() => {
    const engine = new ReelEngine({
      reelLength,
      reels,
      render,
      onReelStop: (i) => {
        stopsRef.current = engine.stops
        if (onReelStopRef.current) onReelStopRef.current(i)
      }
    })
    engine.setStops(stopsRef.current)
    engineRef.current = engine
    return () => {
      stopsRef.current = engine.stops
      engine.destroy()
      if (engineRef.current === engine) engineRef.current = null
    }
  }, [reelLength, reels, render])

  useEffect(() => {
    if (engineRef.current) engineRef.current.setInstant(reducedMotion)
  }, [reducedMotion])

  // Stable callback refs; re-applying the position on attach covers StrictMode's double mount.
  const attach = useMemo(() => Array.from({ length: reels }, (_, i) => (el: HTMLDivElement | null) => {
    elements.current[i] = el
    if (el && engineRef.current) engineRef.current.renderAll()
  }), [reels])

  const spin = useCallback(() => {
    const engine = engineRef.current
    if (!engine) return
    engine.setInstant(reducedMotion)
    engine.spin()
  }, [reducedMotion])

  const land = useCallback(async (stops: number[]): Promise<LandResult> => {
    const engine = engineRef.current
    if (!engine) {
      stopsRef.current = stops
      return { cancelled: true }
    }
    const result = await engine.land(stops)
    stopsRef.current = engine.stops
    return result
  }, [])

  const setStops = useCallback((stops: number[]) => {
    stopsRef.current = stops
    const engine = engineRef.current
    if (engine && !engine.busy) engine.setStops(stops)
  }, [])

  const currentStops = useCallback(() => (engineRef.current ? engineRef.current.stops : stopsRef.current), [])

  return useMemo(() => ({ attach, spin, land, setStops, currentStops }), [attach, spin, land, setStops, currentStops])
}
