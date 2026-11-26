import { memo } from 'react'
import { SymbolIcon, symbolName } from './Symbols.jsx'
import { VIEW_H, VIEW_W, lineById, lineColor, linePoints, terminals } from '../lib/lines.js'

// The strip is two copies of the real reel: any offset in [0, 30) plus the three visible rows
// (and the partly visible fourth while moving) stays inside it, and the wrap is seamless.
export const STRIP_COPIES = 2

const Strip = memo(function Strip ({ reel, symbols, attach, winCells }) {
  const cells = []
  for (let c = 0; c < STRIP_COPIES; c++) {
    symbols.forEach((id, idx) => {
      const index = c * symbols.length + idx
      const win = winCells.has(`${reel}:${index}`)
      cells.push(
        <div className={`cell${win ? ' cell-win' : ''}`} key={index}>
          <SymbolIcon id={id} />
        </div>
      )
    })
  }
  return <div className='reel-strip' ref={attach} style={{ '--strip-cells': symbols.length * STRIP_COPIES }}>{cells}</div>
})

function Terminals ({ side, lit }) {
  return (
    <div className={`terminals terminals-${side}`} aria-hidden='true'>
      {terminals(side).map((t) => (
        <span
          key={t.id}
          className={`terminal${lit.has(t.id) ? ' is-lit' : ''}`}
          style={{ top: `${(t.y / VIEW_H) * 100}%`, '--line': lineColor(t.id) }}
        >
          {t.id}
        </span>
      ))}
    </div>
  )
}

function PaylineOverlay ({ wins, animate }) {
  if (!wins.length) return null
  return (
    <svg className={`payline-overlay${animate ? ' is-animated' : ''}`} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} preserveAspectRatio='none' aria-hidden='true'>
      {wins.map((w, n) => {
        const line = lineById(w.line)
        if (!line) return null
        const points = linePoints(line)
        return (
          <g key={w.line} className='payline' style={{ '--line': lineColor(w.line), '--delay': `${n * 140}ms` }}>
            <polyline className='payline-glow' points={points} pathLength='1' />
            <polyline className='payline-core' points={points} pathLength='1' />
            <polyline className='payline-flow' points={points} />
          </g>
        )
      })}
    </svg>
  )
}

const describe = (reels, stops) => stops
  .map((stop, i) => `Reel ${i + 1}: ${[0, 1, 2].map((r) => symbolName(reels[i][(stop + r) % reels[i].length])).join(', ')}`)
  .join('. ')

export default function ReelWindow ({ reels, attach, reelBoxRef, stops, winCells, wins, phase, reducedMotion }) {
  const lit = new Set(wins.map((w) => w.line))
  const hasWin = phase === 'result' && wins.length > 0
  return (
    <div className={`reel-bay${hasWin ? ' has-win' : ''}${phase === 'spinning' ? ' is-spinning' : ''}`}>
      <Terminals side='left' lit={lit} />
      <div className='reel-window' role='img' aria-label={phase === 'spinning' ? 'Reels spinning' : describe(reels, stops)}>
        <div className='reels'>
          {reels.map((symbols, i) => (
            <div className='reel' key={i} ref={reelBoxRef(i)}>
              <Strip reel={i} symbols={symbols} attach={attach[i]} winCells={winCells} />
            </div>
          ))}
        </div>
        <PaylineOverlay wins={hasWin ? wins : []} animate={!reducedMotion} />
      </div>
      <Terminals side='right' lit={lit} />
    </div>
  )
}
