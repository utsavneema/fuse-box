import type { ReactNode } from 'react'
import { PAYLINES } from '@fuse-box/slot-math'
import type { Payline } from '@fuse-box/slot-math'
import { lineColor } from '../lib/lines.ts'
import { cx, mono } from '../ui/styles.ts'

const S = 10
const G = 1.5

function LineDiagram ({ line }: { line: Payline }) {
  const w = S * 3 + G * 2
  const h = S * 3 + G * 2
  const centre = (reel: number, row: number) => `${reel * (S + G) + S / 2},${row * (S + G) + S / 2}`
  const cells: ReactNode[] = []
  for (let reel = 0; reel < 3; reel++) {
    for (let row = 0; row < 3; row++) {
      const on = line.rows[reel] === row
      cells.push(<rect key={`${reel}${row}`} x={reel * (S + G)} y={row * (S + G)} width={S} height={S} rx='1.5' className={on ? '[fill:color-mix(in_srgb,var(--line)_28%,#0d0f12)] [stroke:var(--line)] [stroke-width:0.8]' : '[fill:#191d22] [stroke:#2a3037] [stroke-width:0.6]'} />)
    }
  }
  return (
    <svg viewBox={`-1 -1 ${w + 2} ${h + 2}`} className='w-full max-w-14 h-auto' style={{ '--line': lineColor(line.id) }} aria-hidden='true'>
      {cells}
      <polyline points={line.rows.map((row, reel) => centre(reel, row)).join(' ')} className='fill-none [stroke:var(--line)] [stroke-width:1.6] [stroke-linecap:round] [stroke-linejoin:round]' />
    </svg>
  )
}

export default function PaylinesLegend ({ lit = new Set() }: { lit?: Set<number> }) {
  return (
    <ul className='list-none m-0 p-0 grid grid-cols-5 gap-2'>
      {PAYLINES.map((line) => (
        <li key={line.id} className={cx('flex flex-col items-center gap-[5px] px-1 py-1.5 rounded-control bg-[rgba(0,0,0,0.25)] border min-w-0', lit.has(line.id) ? '[border-color:var(--line)] shadow-[0_0_12px_color-mix(in_srgb,var(--line)_35%,transparent)]' : 'border-transparent')} style={{ '--line': lineColor(line.id) }}>
          <LineDiagram line={line} />
          <span className='text-[11px] text-muted text-center leading-[1.25]'><span className={cx(mono, '[color:var(--line)] font-semibold')}>{line.id}</span> {line.name}</span>
        </li>
      ))}
    </ul>
  )
}
