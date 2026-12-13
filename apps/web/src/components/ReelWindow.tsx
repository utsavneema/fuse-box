import { memo } from 'react'
import type { ReactNode } from 'react'
import type { SymbolId } from '@fuse-box/slot-math'
import { SymbolIcon, symbolName } from './Symbols.tsx'
import { VIEW_H, VIEW_W, lineById, lineColor, linePoints, terminals } from '../lib/lines.ts'
import type { Side } from '../lib/lines.ts'
import type { SpinWin } from '../api/types.ts'
import { cx } from '../ui/styles.ts'

// is-fast (set by the reel engine) blurs a strip at full speed; has-win dims every non-winning cell.
const strip = 'absolute top-0 left-0 right-0 h-[calc(100%*var(--strip-cells)/3)] flex flex-col [transform:translate3d(0,calc(var(--offset,0)*-100%/var(--strip-cells)),0)] will-change-transform [&.is-fast]:[filter:blur(1.1px)_brightness(1.08)] motion-reduce:[&.is-fast]:[filter:none]'
const cellBase = 'relative flex-[0_0_calc(100%/var(--strip-cells))] grid place-items-center p-[9%] [transition:opacity_0.3s]'
const cellWin = 'before:absolute before:inset-[5%] before:rounded-[10px] before:shadow-[inset_0_0_0_2px_rgba(55,232,255,0.75),0_0_18px_rgba(55,232,255,0.4)] before:bg-[radial-gradient(circle,rgba(55,232,255,0.14),transparent_70%)] [&>svg]:animate-sym-pulse [&>svg]:[filter:drop-shadow(0_0_8px_var(--glow))] motion-reduce:[&>svg]:animate-none'
const terminal = 'absolute left-1/2 [transform:translate(-50%,-50%)] w-5 h-4 grid place-items-center [font:600_10px/1_var(--font-mono)] border rounded-[3px] [transition:background_0.2s,color_0.2s,box-shadow_0.2s] upto-560:w-[18px] upto-560:h-[15px] upto-560:text-[9px]'
const paylineDraw = 'group-[.is-animated]/overlay:[stroke-dasharray:1] group-[.is-animated]/overlay:[stroke-dashoffset:1] group-[.is-animated]/overlay:animate-[draw-line_420ms_ease-out_var(--delay)_both]'
const polyline = 'fill-none [stroke-linecap:round] [stroke-linejoin:round]'

// The strip is two copies of the real reel: any offset in [0, 30) plus the three visible rows
// (and the partly visible fourth while moving) stays inside it, and the wrap is seamless.
export const STRIP_COPIES = 2

export type Phase = 'idle' | 'spinning' | 'result'

const Strip = memo(function Strip ({ reel, symbols, attach, winCells }: { reel: number, symbols: SymbolId[], attach: (el: HTMLDivElement | null) => void, winCells: Set<string> }) {
  const cells: ReactNode[] = []
  for (let c = 0; c < STRIP_COPIES; c++) {
    symbols.forEach((id, idx) => {
      const index = c * symbols.length + idx
      const win = winCells.has(`${reel}:${index}`)
      cells.push(
        <div className={cx(cellBase, win ? cellWin : 'group-[.has-win]/bay:opacity-[0.32]')} key={index}>
          <SymbolIcon id={id} />
        </div>
      )
    })
  }
  return <div className={strip} ref={attach} style={{ '--strip-cells': symbols.length * STRIP_COPIES }}>{cells}</div>
})

function Terminals ({ side, lit }: { side: Side, lit: Set<number> }) {
  return (
    <div className='relative' aria-hidden='true'>
      {terminals(side).map((t) => (
        <span
          key={t.id}
          className={cx(terminal, lit.has(t.id) ? 'text-[#06100f] [background:var(--line)] [border-color:var(--line)] shadow-[0_0_10px_var(--line)]' : 'text-faint bg-[#1b1f24] border-[#343b43]')}
          style={{ top: `${(t.y / VIEW_H) * 100}%`, '--line': lineColor(t.id) }}
        >
          {t.id}
        </span>
      ))}
    </div>
  )
}

function PaylineOverlay ({ wins, animate }: { wins: SpinWin[], animate: boolean }) {
  if (!wins.length) return null
  return (
    <svg className={cx('group/overlay absolute inset-0 w-full h-full overflow-visible pointer-events-none z-[2] [filter:drop-shadow(0_0_5px_rgba(55,232,255,0.45))]', animate && 'is-animated')} viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} preserveAspectRatio='none' aria-hidden='true'>
      {wins.map((w, n) => {
        const line = lineById(w.line)
        if (!line) return null
        const points = linePoints(line)
        return (
          <g key={w.line} style={{ '--line': lineColor(w.line), '--delay': `${n * 140}ms` }}>
            <polyline className={cx(polyline, '[stroke:var(--line)] [stroke-width:15] opacity-[0.22]', paylineDraw)} points={points} pathLength='1' />
            <polyline className={cx(polyline, '[stroke:var(--line)] [stroke-width:4.5]', paylineDraw)} points={points} pathLength='1' />
            <polyline className={cx(polyline, '[stroke:#fff] [stroke-width:2] [stroke-dasharray:5_19] opacity-85 group-[.is-animated]/overlay:animate-[flow_0.8s_linear_infinite,fade-in_200ms_ease-out_calc(var(--delay)_+_380ms)_both]')} points={points} />
          </g>
        )
      })}
    </svg>
  )
}

const describe = (reels: SymbolId[][], stops: number[]) => stops
  .map((stop, i) => `Reel ${i + 1}: ${[0, 1, 2].map((r) => symbolName(reels[i][(stop + r) % reels[i].length])).join(', ')}`)
  .join('. ')

interface ReelWindowProps {
  reels: SymbolId[][]
  attach: Array<(el: HTMLDivElement | null) => void>
  reelBoxRef: (i: number) => (el: HTMLDivElement | null) => void
  stops: number[]
  winCells: Set<string>
  wins: SpinWin[]
  phase: Phase
  reducedMotion: boolean
}

export default function ReelWindow ({ reels, attach, reelBoxRef, stops, winCells, wins, phase, reducedMotion }: ReelWindowProps) {
  const lit = new Set(wins.map((w) => w.line))
  const hasWin = phase === 'result' && wins.length > 0
  return (
    <div className={cx('group/bay w-full max-w-[560px] mx-auto grid grid-cols-[22px_minmax(0,1fr)_22px] gap-1.5 px-2 py-2.5 bg-well border border-black rounded-panel shadow-[inset_0_3px_14px_rgba(0,0,0,0.85),0_1px_0_rgba(255,255,255,0.05)] upto-560:grid-cols-[20px_minmax(0,1fr)_20px] upto-560:gap-1 upto-560:px-[5px] upto-560:py-2', hasWin && 'has-win', phase === 'spinning' && 'is-spinning')}>
      <Terminals side='left' lit={lit} />
      <div className='relative aspect-[320/300] rounded-md [transition:box-shadow_0.35s] group-[.is-live]/machine:shadow-[0_0_0_1px_rgba(55,232,255,0.5),0_0_34px_rgba(55,232,255,0.28)]' role='img' aria-label={phase === 'spinning' ? 'Reels spinning' : describe(reels, stops)}>
        <div className='absolute inset-0 grid grid-cols-3 gap-x-[calc(100%*10/320)]'>
          {reels.map((symbols, i) => (
            <div className='relative overflow-hidden rounded-md bg-[linear-gradient(180deg,#0b0d10,#15191e_50%,#0b0d10)] shadow-[inset_0_0_0_1px_#2a3037] after:absolute after:inset-0 after:pointer-events-none after:bg-[linear-gradient(180deg,rgba(0,0,0,0.55),transparent_17%,transparent_83%,rgba(0,0,0,0.55))] after:rounded-[inherit] after:z-[1] [&.just-stopped]:animate-reel-thunk' key={i} ref={reelBoxRef(i)}>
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
