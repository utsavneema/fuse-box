import { useEffect, useState } from 'react'

const QUERY = '(prefers-reduced-motion: reduce)'

const read = () => {
  try {
    return window.matchMedia(QUERY).matches
  } catch {
    return false
  }
}

export function useReducedMotion () {
  const [reduced, setReduced] = useState(read)
  useEffect(() => {
    let mq
    try {
      mq = window.matchMedia(QUERY)
    } catch {
      return
    }
    const onChange = () => setReduced(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])
  return reduced
}
