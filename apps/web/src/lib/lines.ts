import { PAYLINES } from '@fuse-box/slot-math'
import type { Payline } from '@fuse-box/slot-math'

export const LINE_COLORS: Record<number, string> = { 1: '#37e8ff', 2: '#b8ff3c', 3: '#ff8a3d', 4: '#c38bff', 5: '#ff5c9a' }
export const lineColor = (id: number): string => LINE_COLORS[id] || '#37e8ff'
export const lineById = (id: number): Payline | undefined => PAYLINES.find((l) => l.id === id)

// Overlay geometry in viewBox units: three 100×100 cells per reel, 10-unit gutters between reels.
// The reel window's CSS (aspect ratio and column gap) mirrors these numbers.
export const CELL = 100
export const GAP = 10
export const VIEW_W = CELL * 3 + GAP * 2
export const VIEW_H = CELL * 3

export type Side = 'left' | 'right'

export const cellCenter = (reel: number, row: number): { x: number, y: number } => ({ x: reel * (CELL + GAP) + CELL / 2, y: row * CELL + CELL / 2 })

// Two lines start on the same row at each edge, so their terminals sit just above/below centre.
const SPLIT = 13
const terminalY = (row: number, id: number, side: Side): number => {
  const centre = row * CELL + CELL / 2
  if (row === 1) return centre
  const pairs: Record<number, number[]> = side === 'left' ? { 0: [2, 4], 2: [5, 3] } : { 0: [2, 5], 2: [4, 3] }
  const [upper] = pairs[row]
  return centre + (id === upper ? -SPLIT : SPLIT)
}

export const terminals = (side: Side): Array<{ id: number, y: number }> => PAYLINES.map((line) => {
  const row = side === 'left' ? line.rows[0] : line.rows[line.rows.length - 1]
  return { id: line.id, y: terminalY(row, line.id, side) }
})

export const linePoints = (line: Payline): string => {
  const left = terminalY(line.rows[0], line.id, 'left')
  const right = terminalY(line.rows[2], line.id, 'right')
  const pts = [{ x: 0, y: left }, ...line.rows.map((row, reel) => cellCenter(reel, row)), { x: VIEW_W, y: right }]
  return pts.map((p) => `${p.x},${p.y}`).join(' ')
}

/** Cells (reel, row) covered by the winning lines of a spin. */
export const winningCells = (wins: Array<{ line: number }> = []): Set<string> => {
  const cells = new Set<string>()
  for (const w of wins) {
    const line = lineById(w.line)
    if (line) line.rows.forEach((row, reel) => cells.add(`${reel}:${row}`))
  }
  return cells
}
