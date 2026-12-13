import { useCallback, useEffect, useState } from 'react'
import { api } from '../api/client.ts'
import type { LedgerEntry } from '../api/types.ts'
import { useAuth } from '../context/AuthContext.tsx'
import { ErrorNote, LoadMore, Loading, Notice } from '../components/ui.tsx'
import type { UiError } from '../components/ui.tsx'
import { formatCredits, formatDateTime, formatSignedCredits } from '../lib/format.ts'
import { btn, cx, emptyRow, hideSm, mono, page, pageHead, pageTitle, panelHead, panelTitle, plate, statLabel, table, tableWrap, td, th } from '../ui/styles.ts'

const KIND_LABEL: Record<string, string> = { signup_bonus: 'Signup bonus', faucet: 'Faucet', bet: 'Stake', win: 'Win' }
const PAGE_SIZE = 20

const tagBase = 'inline-block px-2 py-0.5 rounded-sm text-[12px] font-semibold border whitespace-nowrap'
const TAG: Record<string, string> = {
  win: 'text-win border-[rgba(70,224,138,0.4)]',
  bet: 'text-[#c9cfd5] border-edge-2',
  faucet: 'text-amber-2 border-[rgba(255,179,0,0.4)]',
  signup_bonus: 'text-amber-2 border-[rgba(255,179,0,0.4)]'
}

const mergeById = (prev: LedgerEntry[], next: LedgerEntry[]) => {
  const seen = new Set(prev.map((e) => e.id))
  return [...prev, ...next.filter((e) => !seen.has(e.id))]
}

export default function WalletPage () {
  const { balance, setBalance, refreshBalance } = useAuth()
  const [entries, setEntries] = useState<LedgerEntry[]>([])
  const [nextBeforeId, setNextBeforeId] = useState<number | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadingMore, setLoadingMore] = useState(false)
  const [ledgerError, setLedgerError] = useState<UiError | null>(null)
  const [faucetBusy, setFaucetBusy] = useState(false)
  const [faucetError, setFaucetError] = useState<UiError | null>(null)
  const [faucetMessage, setFaucetMessage] = useState<string | null>(null)

  const loadFirst = useCallback(async () => {
    setLoading(true)
    setLedgerError(null)
    try {
      const res = await api.ledger({ limit: PAGE_SIZE })
      setEntries(res.entries || [])
      setNextBeforeId(res.nextBeforeId ?? null)
    } catch (err) {
      setLedgerError(err as UiError)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadFirst()
    refreshBalance()
  }, [loadFirst, refreshBalance])

  const loadMore = async () => {
    if (nextBeforeId === null || nextBeforeId === undefined) return
    setLoadingMore(true)
    setLedgerError(null)
    try {
      const res = await api.ledger({ limit: PAGE_SIZE, beforeId: nextBeforeId })
      setEntries((prev) => mergeById(prev, res.entries || []))
      setNextBeforeId(res.nextBeforeId ?? null)
    } catch (err) {
      setLedgerError(err as UiError)
    } finally {
      setLoadingMore(false)
    }
  }

  const faucet = async () => {
    setFaucetBusy(true)
    setFaucetError(null)
    setFaucetMessage(null)
    try {
      const res = await api.faucet()
      if (typeof res.balance === 'number') setBalance(res.balance)
      setFaucetMessage(`+${formatCredits(res.credited)} credits added.`)
      loadFirst()
    } catch (err) {
      setFaucetError(err as UiError)
    } finally {
      setFaucetBusy(false)
    }
  }

  return (
    <div className={page}>
      <div className={pageHead}>
        <div>
          <h1 className={pageTitle}>Wallet</h1>
          <p className='text-muted'>Every change to your balance is an append-only ledger entry.</p>
        </div>
      </div>

      <section className={cx(plate, 'flex flex-wrap items-center justify-between gap-y-4 gap-x-6')}>
        <div>
          <div className={statLabel}>Balance</div>
          <div className={cx(mono, 'text-[34px] font-semibold text-amber-2 [text-shadow:0_0_12px_rgba(255,179,0,0.4)] wrap-anywhere')}>{formatCredits(balance)} <small className='text-[13px] text-[#8a6a1a] tracking-[0.1em]'>CR</small></div>
        </div>
        <div className='flex flex-col gap-1.5 items-start'>
          <button type='button' className={btn('primary')} onClick={faucet} disabled={faucetBusy}>
            {faucetBusy ? 'Requesting…' : 'Top up from the faucet'}
          </button>
          <span className='text-muted text-[13px]'>Available when your balance is under 100.00, once a minute.</span>
        </div>
        <div className='basis-full flex flex-col gap-2 empty:hidden'>
          <ErrorNote error={faucetError} />
          <Notice tone='success'>{faucetMessage}</Notice>
        </div>
      </section>

      <section className={plate}>
        <div className={panelHead}>
          <h2 className={panelTitle}>Ledger</h2>
          <button type='button' className={btn('ghost', 'sm')} onClick={loadFirst} disabled={loading}>Refresh</button>
        </div>
        <ErrorNote error={ledgerError} onRetry={entries.length ? loadMore : loadFirst} />
        {loading && !entries.length
          ? <Loading />
          : entries.length === 0
            ? <p className={cx('text-muted', emptyRow)}>No ledger entries yet.</p>
            : (
              <>
                <div className={tableWrap}>
                  <table className={table}>
                    <thead>
                      <tr>
                        <th className={th()}>Time</th>
                        <th className={th()}>Kind</th>
                        <th className={th(true)}>Amount</th>
                        <th className={th(true, hideSm)}>Balance after</th>
                        <th className={th(false, hideSm)}>Reference</th>
                      </tr>
                    </thead>
                    <tbody>
                      {entries.map((e) => (
                        <tr key={e.id}>
                          <td className={td(false, 'text-muted text-[13px]')}>{formatDateTime(e.createdAt)}</td>
                          <td className={td()}><span className={cx(tagBase, TAG[e.kind] || 'border-edge-2')}>{KIND_LABEL[e.kind] || e.kind}</span></td>
                          <td className={td(true, cx(mono, e.amount > 0 ? 'text-win' : e.amount < 0 ? 'text-lose' : ''))}>{formatSignedCredits(e.amount)}</td>
                          <td className={td(true, cx(mono, hideSm))}>{formatCredits(e.balanceAfter)}</td>
                          <td className={td(false, cx(hideSm, 'text-muted text-[13px]'))}>{e.refType ? <>{e.refType} <code>#{e.refId}</code></> : '—'}</td>
                        </tr>
                      ))}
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
