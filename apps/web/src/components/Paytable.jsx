import { MODEL } from '@fuse-box/slot-math'
import { SymbolIcon, symbolName } from './Symbols.jsx'
import { formatMultiplier } from '../lib/format.js'

const countOn = (reel, id) => reel.filter((s) => s === id).length

/**
 * The published paytable. `model` is GET /slots/model's model when available; the browser's copy
 * of the same model is the fallback. withCounts adds symbol counts per reel strip.
 */
export default function Paytable ({ model = MODEL, withCounts = false }) {
  const paytable = model.paytable || MODEL.paytable
  const symbols = (model.symbols || MODEL.symbols).map((s) => s.id)
  const reels = model.reels || MODEL.reels
  const wild = model.wild || MODEL.wild

  if (withCounts) {
    return (
      <div className='table-wrap'>
        <table className='table paytable-table'>
          <thead>
            <tr>
              <th>Symbol</th>
              <th className='num'>Pays</th>
              {reels.map((_, i) => <th className='num' key={i}><span className='hide-sm'>Reel </span><span className='show-sm'>R</span>{i + 1}</th>)}
            </tr>
          </thead>
          <tbody>
            {symbols.map((id) => (
              <tr key={id}>
                <td>
                  <span className='pt-symbol'>
                    <SymbolIcon id={id} />
                    <span>{symbolName(id)}</span>
                  </span>
                </td>
                <td className='num mono pt-pay'>{formatMultiplier(paytable[id])}</td>
                {reels.map((reel, i) => <td className='num mono' key={i}>{countOn(reel, id)}<span className='muted hide-sm'>/{reel.length}</span></td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className='paytable'>
      <ul className='pt-list'>
        {symbols.map((id) => (
          <li key={id} className={`pt-row${id === wild ? ' is-wild' : ''}`}>
            <span className='pt-icons' aria-hidden='true'>
              <SymbolIcon id={id} /><SymbolIcon id={id} /><SymbolIcon id={id} />
            </span>
            <span className='pt-name'>{symbolName(id)}</span>
            <span className='pt-pay mono'>{formatMultiplier(paytable[id])}</span>
          </li>
        ))}
      </ul>
      <p className='pt-note'>
        <strong>FUSE is wild</strong> — it stands in for any symbol to complete a line, and three FUSE pay {formatMultiplier(paytable[wild])}.
        Pays are × your total stake for three of a kind on a line; wins on different lines add up.
      </p>
    </div>
  )
}
