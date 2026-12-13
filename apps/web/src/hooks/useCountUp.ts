import { useLayoutEffect, useState } from 'react'

/** Counts from 0 up to `target` (integer minor units) with an ease-out; `key` restarts it. */
export function useCountUp (target: number, { duration = 900, instant = false, key }: { duration?: number, instant?: boolean, key?: unknown } = {}): number {
  const [value, setValue] = useState(target)

  // Layout effect: reset to 0 before paint so a new win never flashes its final amount first.
  useLayoutEffect(() => {
    if (instant || !target) {
      setValue(target)
      return
    }
    let frame: number | null = null
    const start = performance.now()
    const step = (now: number) => {
      const x = Math.min(1, (now - start) / duration)
      setValue(Math.round(target * (1 - Math.pow(1 - x, 3))))
      if (x < 1) frame = requestAnimationFrame(step)
    }
    setValue(0)
    frame = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frame as number)
  }, [target, duration, instant, key])

  return value
}
