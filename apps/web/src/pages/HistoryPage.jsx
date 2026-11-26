import { Fragment, useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api/client.js'
import MiniGrid from '../components/MiniGrid.jsx'
import SeedPanel from '../components/SeedPanel.jsx'
import { Check, ErrorNote, LoadMore, Loading } from '../components/ui.jsx'
import { formatClock, formatCredits, formatDateTime, formatMultiplier } from '../lib/format.js'
import { winningCells } from '../lib/lines.js'
import { verifierPrefill, verifyStoredSpin } from '../lib/verify.js'

const PAGE_SIZE = 20

function VerifyResult ({ spin, result }) {
  if (result.unsupported || result.error) return <p className='note note-warn'>{result.message || result.error}</p>
  return (
    <div className='verify-result'>
      <div className='checks'>
        <Check ok={result.hashOk}>Seed hash</Check>
        <Check ok={result.stopsOk}>Stops {result.computed.stops.join(', ')}</Check>
        <Check ok={result.payoutOk}>Payout {formatMultiplier(result.computed.totalMultiplier)} = {formatCredits(spin.payout)}</Check>
      </div>
      <p className={`small ${result.valid ? 'text-win' : 'text-lose'}`}>
        {result.valid ? 'Recomputed in your browser: this spin is exactly what the committed seed produced.' : 'Mismatch: this spin does not follow from the revealed seed.'}
        {' '}<Link className='link' to='/fairness' state={{ verify: verifierPrefill(spin) }}>Open in verifier →</Link>
      </p>
    </div>
  )
}

export default function HistoryPage () {
  const [spins, setSpins] = useState([])
  const [nextBeforeId, setNextBeforeId] = useState(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState(null)
  const [verified, setVerified] = useState({})

  const loadFirst = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.spins({ limit: PAGE_SIZE })
      setSpins(res.spins || [])
      setNextBeforeId(res.nextBeforeId ?? null)
      setVerified({})
    } catch (err) {
      setError(err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { loadFirst() }, [loadFirst])

  const loadMore = async () => {
    if (nextBeforeId === null || nextBeforeId === undefined) return
    setLoadingMore(true)
    setError(null)
    try {
      const res = await api.spins({ limit: PAGE_SIZE, beforeId: nextBeforeId })
      setSpins((prev) => {
        const seen = new Set(prev.map((s) => s.id))
        return [...prev, ...(res.spins || []).filter((s) => !seen.has(s.id))]
      })
      setNextBeforeId(res.nextBeforeId ?? null)
    } catch (err) {
      setError(err)
    } finally {
      setLoadingMore(false)
    }
  }

  const toggleVerify = (spin) => {
    setVerified((v) => {
      if (v[spin.id]) {
        const { [spin.id]: _, ...rest } = v
        return rest
      }
      return { ...v, [spin.id]: verifyStoredSpin(spin) }
    })
  }

  return (
    <div className='page history-page'>
      <div className='page-head'>
        <div>
          <h1 className='page-title'>History</h1>
          <p className='muted'>Every spin you made, and the seeds that decided them.</p>
        </div>
      </div>

      <SeedPanel onRotated={loadFirst} />

      <section className='plate'>
        <div className='panel-head'>
          <h2 className='panel-title'>Spins</h2>
          <button type='button' className='btn btn-ghost btn-sm' onClick={loadFirst} disabled={loading}>Refresh</button>
        </div>
        <ErrorNote error={error} onRetry={spins.length ? loadMore : loadFirst} />
        {loading && !spins.length
          ? <Loading />
          : spins.length === 0
            ? <p className='muted empty-row'>No spins yet. <Link to='/' className='link'>Go spin the reels →</Link></p>
            : (
              <>
                <div className='table-wrap'>
                  <table className='table spins-table'>
                    <thead>
                      <tr>
                        <th>Time</th>
                        <th className='num hide-sm'>Stake</th>
                        <th>Grid</th>
                        <th className='num'>Total</th>
                        <th className='num'>Payout</th>
                        <th className='num hide-sm'>Nonce</th>
                        <th className='num'>Proof</th>
                      </tr>
                    </thead>
                    <tbody>
                      {spins.map((s) => {
                        const result = verified[s.id]
                        return (
                          <Fragment key={s.id}>
                            <tr className={s.payout > 0 ? 'row-win' : ''}>
                              <td className='muted small'>
                                <span className='hide-sm'>{formatDateTime(s.createdAt)}</span>
                                <span className='show-sm' title={formatDateTime(s.createdAt)}>{formatClock(s.createdAt)}</span>
                              </td>
                              <td className='num mono hide-sm'>{formatCredits(s.amount)}</td>
                              <td><MiniGrid grid={s.grid} win={winningCells(s.wins)} size='xs' /></td>
                              <td className='num mono'>{s.totalMultiplier > 0 ? formatMultiplier(s.totalMultiplier) : '—'}</td>
                              <td className={`num mono ${s.payout > 0 ? 'text-win' : 'muted'}`}>{formatCredits(s.payout)}</td>
                              <td className='num mono hide-sm'>{s.nonce}</td>
                              <td className='num'>
                                {s.serverSeed
                                  ? (
                                    <button type='button' className={`btn btn-sm ${result ? (result.valid ? 'btn-ok' : 'btn-bad') : 'btn-ghost'}`} onClick={() => toggleVerify(s)} aria-expanded={Boolean(result)}>
                                      {result ? (result.valid ? '✓ Valid' : '✗ Check') : 'Verify'}
                                    </button>
                                    )
                                  : <span className='sealed small' title='Rotate your seed to reveal the server seed for this spin'>sealed</span>}
                              </td>
                            </tr>
                            {result && (
                              <tr className='verify-row'>
                                <td colSpan={7}><VerifyResult spin={s} result={result} /></td>
                              </tr>
                            )}
                          </Fragment>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
                <LoadMore nextBeforeId={nextBeforeId} loading={loadingMore} onClick={loadMore} />
              </>
              )}
      </section>
    </div>
  )
}
