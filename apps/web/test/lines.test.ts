import { describe, expect, it } from 'vitest'
import { PAYLINES } from '@fuse-box/slot-math'
import { VIEW_H, VIEW_W, cellCenter, lineById, lineColor, linePoints, terminals, winningCells } from '../src/lib/lines.ts'

describe('payline geometry', () => {
  it('matches the reel window: three 100-unit cells per reel with 10-unit gutters', () => {
    expect(VIEW_W).toBe(320)
    expect(VIEW_H).toBe(300)
    expect(cellCenter(2, 1)).toEqual({ x: 270, y: 150 })
  })

  it('gives every line a colour and falls back to cyan', () => {
    expect(lineColor(1)).toBe('#37e8ff')
    expect(lineColor(4)).toBe('#c38bff')
    expect(lineColor(99)).toBe('#37e8ff')
    expect(lineById(5)?.name).toBe('Diagonal up')
  })

  it('splits terminals that share an edge row', () => {
    const left = terminals('left')
    expect(left).toHaveLength(PAYLINES.length)
    expect(left.find((t) => t.id === 1)?.y).toBe(150)
    expect(left.find((t) => t.id === 2)?.y).toBe(37)
    expect(left.find((t) => t.id === 4)?.y).toBe(63)
  })

  it('draws a line from edge to edge through its cells', () => {
    expect(linePoints(PAYLINES[0])).toBe('0,150 50,150 160,150 270,150 320,150')
  })

  it('collects the cells covered by winning lines', () => {
    expect([...winningCells([{ line: 4 }])].sort()).toEqual(['0:0', '1:1', '2:2'])
    expect(winningCells().size).toBe(0)
  })
})
