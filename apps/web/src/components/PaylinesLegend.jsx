import { PAYLINES } from '@fuse-box/slot-math'
import { lineColor } from '../lib/lines.js'

const S = 10
const G = 1.5

function LineDiagram ({ line }) {
  const w = S * 3 + G * 2
  const h = S * 3 + G * 2
  const centre = (reel, row) => `${reel * (S + G) + S / 2},${row * (S + G) + S / 2}`
  const cells = []
  for (let reel = 0; reel < 3; reel++) {
    for (let row = 0; row < 3; row++) {
      const on = line.rows[reel] === row
      cells.push(<rect key={`${reel}${row}`} x={reel * (S + G)} y={row * (S + G)} width={S} height={S} rx='1.5' className={on ? 'pl-on' : 'pl-off'} />)
    }
  }
  return (
    <svg viewBox={`-1 -1 ${w + 2} ${h + 2}`} className='pl-diagram' style={{ '--line': lineColor(line.id) }} aria-hidden='true'>
      {cells}
      <polyline points={line.rows.map((row, reel) => centre(reel, row)).join(' ')} className='pl-wire' />
    </svg>
  )
}

export default function PaylinesLegend ({ lit = new Set() }) {
  return (
    <ul className='pl-legend'>
      {PAYLINES.map((line) => (
        <li key={line.id} className={`pl-item${lit.has(line.id) ? ' is-lit' : ''}`} style={{ '--line': lineColor(line.id) }}>
          <LineDiagram line={line} />
          <span className='pl-label'><span className='pl-id mono'>{line.id}</span> {line.name}</span>
        </li>
      ))}
    </ul>
  )
}
