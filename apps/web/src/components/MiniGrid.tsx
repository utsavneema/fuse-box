import type { ReactNode } from 'react'
import type { Grid } from '@fuse-box/slot-math'
import { SymbolIcon, symbolName } from './Symbols.tsx'
import { cx } from '../ui/styles.ts'

const SIZE = {
  xs: '[--mini:17px] upto-640:[--mini:15px] gap-0.5 p-[3px]',
  sm: '[--mini:22px] gap-0.5 p-[3px]',
  md: '[--mini:54px] gap-1 p-[5px]'
}

/** A small 3×3 picture of a spin. grid[reel][row]; `win` holds "reel:row" keys to highlight. */
export default function MiniGrid ({ grid, win, size = 'sm' }: { grid: Grid | null | undefined, win?: Set<string>, size?: 'xs' | 'sm' | 'md' }) {
  if (!Array.isArray(grid) || grid.length === 0) return <span className='text-muted'>—</span>
  const rows = grid[0].length
  const label = grid.map((col, i) => `Reel ${i + 1}: ${col.map(symbolName).join(', ')}`).join('. ')
  const cells: ReactNode[] = []
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < grid.length; i++) {
      const lit = win && win.has(`${i}:${r}`)
      cells.push(
        <span className={cx('grid place-items-center rounded-[3px] [&>svg]:[filter:none]', size === 'md' ? 'p-[5px]' : 'p-px', lit ? 'bg-[rgba(55,232,255,0.16)] shadow-[inset_0_0_0_1px_rgba(55,232,255,0.6)]' : size === 'md' && 'bg-[#101317]')} key={`${i}:${r}`}>
          <SymbolIcon id={grid[i][r]} />
        </span>
      )
    }
  }
  return (
    <span className={cx('inline-grid grid-cols-[repeat(var(--cols,3),var(--mini))] auto-rows-[var(--mini)] bg-well border border-[#262c33] rounded-[5px] align-middle', SIZE[size])} role='img' aria-label={label} style={{ '--cols': grid.length }}>
      {cells}
    </span>
  )
}
