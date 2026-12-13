import { useCallback, useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { randomHex, sha256Hex } from '@fuse-box/slot-math'
import { api } from '../api/client.ts'
import type { RevealedSeed, SeedState } from '../api/types.ts'
import { Check, ErrorNote, Hash, Loading } from './ui.tsx'
import type { UiError } from './ui.tsx'
import { btn, cx, field, fieldLabel, formActions, input, mono, panelHead, panelSubtitle, panelTitle, plate } from '../ui/styles.ts'

export default function SeedPanel ({ onRotated }: { onRotated?: () => void }) {
  const [seed, setSeed] = useState<SeedState | null>(null)
  const [clientSeed, setClientSeed] = useState('')
  const [error, setError] = useState<UiError | null>(null)
  const [busy, setBusy] = useState(false)
  const [revealed, setRevealed] = useState<RevealedSeed | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const res = await api.seed()
      setSeed(res)
      setClientSeed(res.clientSeed || '')
    } catch (err) {
      setError(err as UiError)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const rotate = async (e: FormEvent) => {
    e.preventDefault()
    const next = clientSeed.trim()
    if (!next) {
      setError({ message: 'The client seed cannot be empty.' })
      return
    }
    setBusy(true)
    setError(null)
    try {
      // Only send a client seed when the player changed it; otherwise the server keeps the current one.
      const res = await api.rotateSeed(next !== seed?.clientSeed ? { clientSeed: next } : {})
      setRevealed(res.revealed)
      setSeed(res.current)
      setClientSeed(res.current?.clientSeed || '')
      if (onRotated) onRotated()
      load()
    } catch (err) {
      setError(err as UiError)
    } finally {
      setBusy(false)
    }
  }

  const hashMatches = revealed ? sha256Hex(revealed.serverSeed) === revealed.serverSeedHash : false

  return (
    <section className={plate}>
      <div className={panelHead}>
        <h2 className={panelTitle}>Seeds</h2>
        <span className='text-muted text-[13px]'>commit → play → reveal</span>
      </div>
      {!seed && !error && <Loading />}
      {seed && (
        <form className='flex flex-col gap-3' onSubmit={rotate}>
          <Hash label='Current server seed hash (the commitment)' value={seed.serverSeedHash} />
          <div className='grid grid-cols-[minmax(0,1fr)_auto] gap-3.5 items-end upto-520:grid-cols-[minmax(0,1fr)]'>
            <label className={field}>
              <span className={fieldLabel}>Client seed (yours to choose)</span>
              <div className='flex gap-2'>
                <input className={cx(input, mono)} value={clientSeed} onChange={(e) => setClientSeed(e.target.value)} spellCheck={false} autoComplete='off' maxLength={128} />
                <button type='button' className={btn('ghost', 'sm')} onClick={() => setClientSeed(randomHex(8))}>Random</button>
              </div>
            </label>
            <div className={field}>
              <span className={fieldLabel}>Next nonce</span>
              <span className={cx(mono, 'block py-[9px] px-3 text-[16px] text-amber-2 bg-well border border-rule rounded-control text-right min-w-20 upto-520:text-left')}>{seed.nonce}</span>
            </div>
          </div>
          <div className={formActions}>
            <button type='submit' className={btn('primary')} disabled={busy}>{busy ? 'Rotating…' : 'Rotate seed & reveal'}</button>
            <span className='text-muted text-[13px]'>Reveals the current server seed so every spin made with it can be verified, then commits to a fresh one.</span>
          </div>
        </form>
      )}
      <ErrorNote error={error} onRetry={seed ? undefined : load} />
      {revealed && (
        <div className='mt-3.5 p-3.5 flex flex-col gap-2.5 rounded-control border border-dashed border-[rgba(55,232,255,0.35)] bg-[rgba(55,232,255,0.03)]'>
          <div className='flex justify-between items-center flex-wrap gap-2'>
            <h3 className={panelSubtitle}>Revealed seed</h3>
            <Check ok={hashMatches}>SHA-256 of the seed matches its hash</Check>
          </div>
          <Hash label='Server seed' value={revealed.serverSeed} />
          <Hash label='Its hash (committed before your spins)' value={revealed.serverSeedHash} />
          <div className='flex flex-wrap gap-y-2 gap-x-[18px] text-muted text-[13px]'>
            <span>Client seed <code>{revealed.clientSeed}</code></span>
            <span>Last nonce used <code>{revealed.lastNonce ?? '—'}</code></span>
          </div>
        </div>
      )}
    </section>
  )
}
