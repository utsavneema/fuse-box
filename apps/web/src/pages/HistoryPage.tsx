import { Fragment, useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router'
import { api } from '../api/client.ts'
import type { Spin } from '../api/types.ts'
import MiniGrid from '../components/MiniGrid.tsx'
import SeedPanel from '../components/SeedPanel.tsx'
import { Check, ErrorNote, LoadMore, Loading, checksRow, note } from '../components/ui.tsx'
import type { UiError } from '../components/ui.tsx'
import { formatClock, formatCredits, formatDateTime, formatMultiplier } from '../lib/format.ts'
import { winningCells } from '../lib/lines.ts'
import { verifierPrefill, verifyStoredSpin } from '../lib/verify.ts'
import type { StoredSpinCheck, VerifiedSpin } from '../lib/verify.ts'
import { btn, cx, emptyRow, hideSm, link, mono, page, pageHead, pageTitle, panelHead, panelTitle, plate, showSm, table, tableWrap, td, th } from '../ui/styles.ts'

const PAGE_SIZE = 20

function VerifyResult ({ spin, result: check }: { spin: Spin, result: StoredSpinCheck }) {
  if (check.unsupported || check.error) return <p className={note('warn')}>{check.message || check.error}</p>
  const result = check as VerifiedSpin // neither unsupported nor an error past the guard above
  return (
    <div className='flex flex-col gap-2 py-1'>
      <div className={checksRow}>
        <Check ok={result.hashOk}>Seed hash</Check>
        <Check ok={result.stopsOk}>Stops {result.computed.stops.join(', ')}</Check>
        <Check ok={result.payoutOk}>Payout {formatMultiplier(result.computed.totalMultiplier)} = {formatCredits(spin.payout)}</Check>
      </div>
      <p className={`text-[13px] ${result.valid ? 'text-win' : 'text-lose'}`}>
        {result.valid ? 'Recomputed in your browser: this spin is exactly what the committed seed produced.' : 'Mismatch: this spin does not follow from the revealed seed.'}
        {' '}<Link className={link} to='/fairness' state={{ verify: verifierPrefill(spin) }}>Open in verifier →</Link>
      </p>
    </div>
  )
}

export default function HistoryPage () {
  const [spins, setSpins] = useState<Spin[]>([])
  const [nextBeforeId, setNextBeforeId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [error, setError] = useState<UiError | null>(null)
  const [verified, setVerified] = useState<Record<number, StoredSpinCheck>>({})

  const loadFirst = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.spins({ limit: PAGE_SIZE })
      setSpins(res.spins || [])
      setNextBeforeId(res.nextBeforeId ?? null)
      setVerified({})
    } catch (err) {
      setError(err as UiError)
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
      setError(err as UiError)
    } finally {
      setLoadingMore(false)
    }
  }

  const toggleVerify = (spin: Spin) => {
    setVerified((v) => {
      if (v[spin.id]) {
        const { [spin.id]: _, ...rest } = v
        return rest
      }
      return { ...v, [spin.id]: verifyStoredSpin(spin) }
    })
  }

  return (
    <div className={page}>
      <div className={pageHead}>
        <div>
          <h1 className={pageTitle}>History</h1>
          <p className='text-muted'>Every spin you made, and the seeds that decided them.</p>
        </div>
      </div>

      <SeedPanel onRotated={loadFirst} />

      <section className={plate}>
        <div className={panelHead}>
          <h2 className={panelTitle}>Spins</h2>
          <button type='button' className={btn('ghost', 'sm')} onClick={loadFirst} disabled={loading}>Refresh</button>
        </div>
        <ErrorNote error={error} onRetry={spins.length ? loadMore : loadFirst} />
        {loading && !spins.length
          ? <Loading />
          : spins.length === 0
            ? <p className={cx('text-muted', emptyRow)}>No spins yet. <Link to='/' className={link}>Go spin the reels →</Link></p>
            : (
              <>
                <div className={tableWrap}>
                  <table className={table}>
                    <thead>
                      <tr>
                        <th className={th()}>Time</th>
                        <th className={th(true, hideSm)}>Stake</th>
                        <th className={th()}>Grid</th>
                        <th className={th(true)}>Total</th>
                        <th className={th(true)}>Payout</th>
                        <th className={th(true, hideSm)}>Nonce</th>
                        <th className={th(true)}>Proof</th>
                      </tr>
                    </thead>
                    <tbody>
                      {spins.map((s) => {
                        const result = verified[s.id]
                        return (
                          <Fragment key={s.id}>
                            <tr className={s.payout > 0 ? '*:bg-[rgba(55,232,255,0.03)]' : ''}>
                              <td className={td(false, 'text-muted text-[13px]')}>
                                <span className={hideSm}>{formatDateTime(s.createdAt)}</span>
                                <span className={showSm} title={formatDateTime(s.createdAt)}>{formatClock(s.createdAt)}</span>
                              </td>
                              <td className={td(true, cx(mono, hideSm))}>{formatCredits(s.amount)}</td>
                              <td className={td()}><MiniGrid grid={s.grid} win={winningCells(s.wins)} size='xs' /></td>
                              <td className={td(true, mono)}>{s.totalMultiplier > 0 ? formatMultiplier(s.totalMultiplier) : '—'}</td>
                              <td className={td(true, cx(mono, s.payout > 0 ? 'text-win' : 'text-muted'))}>{formatCredits(s.payout)}</td>
                              <td className={td(true, cx(mono, hideSm))}>{s.nonce}</td>
                              <td className={td(true)}>
                                {s.serverSeed
                                  ? (
                                    <button type='button' className={btn(result ? (result.valid ? 'ok' : 'bad') : 'ghost', 'table')} onClick={() => toggleVerify(s)} aria-expanded={Boolean(result)}>
                                      {result ? (result.valid ? '✓ Valid' : '✗ Check') : 'Verify'}
                                    </button>
                                    )
                                  : <span className='text-faint font-mono tracking-[0.06em] text-[13px]' title='Rotate your seed to reveal the server seed for this spin'>sealed</span>}
                              </td>
                            </tr>
                            {result && (
                              <tr className='*:bg-well'>
                                <td className={td()} colSpan={7}><VerifyResult spin={s} result={result} /></td>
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
