import { MODEL } from '@fuse-box/slot-math'
import type { Model } from '@fuse-box/slot-math'
import { SymbolIcon, symbolName } from './Symbols.tsx'
import { formatMultiplier } from '../lib/format.ts'
import { cx, hideSm, mono, showSm, table, tableWrap, td, th } from '../ui/styles.ts'

const pay = cx(mono, 'text-[17px] font-semibold text-amber-2')

const countOn = (reel: string[], id: string) => reel.filter((s) => s === id).length

/**
 * The published paytable. `model` is GET /slots/model's model when available; the browser's copy
 * of the same model is the fallback. withCounts adds symbol counts per reel strip.
 */
export default function Paytable ({ model = MODEL, withCounts = false }: { model?: Partial<Model>, withCounts?: boolean }) {
  const paytable = model.paytable || MODEL.paytable
  const symbols = (model.symbols || MODEL.symbols).map((s) => s.id)
  const reels = model.reels || MODEL.reels
  const wild = model.wild || MODEL.wild

  if (withCounts) {
    return (
      <div className={tableWrap}>
        <table className={table}>
          <thead>
            <tr>
              <th className={th()}>Symbol</th>
              <th className={th(true)}>Pays</th>
              {reels.map((_, i) => <th className={th(true)} key={i}><span className={hideSm}>Reel </span><span className={showSm}>R</span>{i + 1}</th>)}
            </tr>
          </thead>
          <tbody>
            {symbols.map((id) => (
              <tr key={id}>
                <td className={td()}>
                  <span className='inline-flex items-center gap-2 [&>svg]:w-[30px] [&>svg]:h-[30px] [&>svg]:flex-none'>
                    <SymbolIcon id={id} />
                    <span>{symbolName(id)}</span>
                  </span>
                </td>
                <td className={td(true, pay)}>{formatMultiplier(paytable[id])}</td>
                {reels.map((reel, i) => <td className={td(true, mono)} key={i}>{countOn(reel, id)}<span className={cx('text-muted', hideSm)}>/{reel.length}</span></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className='flex flex-col gap-2.5'>
      <ul className='list-none m-0 p-0 flex flex-col gap-[5px]'>
        {symbols.map((id) => (
          <li key={id} className={cx('grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 px-2 py-[5px] rounded-control border', id === wild ? 'border-[rgba(255,179,0,0.45)] bg-[rgba(255,179,0,0.06)]' : 'border-transparent bg-[rgba(0,0,0,0.25)]')}>
            <span className='inline-flex gap-0.5 [&>svg]:w-7 [&>svg]:h-7' aria-hidden='true'>
              <SymbolIcon id={id} /><SymbolIcon id={id} /><SymbolIcon id={id} />
            </span>
            <span className='font-semibold min-w-0'>{symbolName(id)}</span>
            <span className={pay}>{formatMultiplier(paytable[id])}</span>
          </li>
        ))}
      </ul>
      <p className='text-[13px] text-muted'>
        <strong className='text-amber'>FUSE is wild</strong> — it stands in for any symbol to complete a line, and three FUSE pay {formatMultiplier(paytable[wild])}.
        Pays are × your total stake for three of a kind on a line; wins on different lines add up.
      </p>
    </div>
  )
}
