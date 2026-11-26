import { useCallback, useEffect, useState } from 'react'
import { randomHex, sha256Hex } from '@fuse-box/slot-math'
import { api } from '../api/client.js'
import { Check, ErrorNote, Hash, Loading } from './ui.jsx'

export default function SeedPanel ({ onRotated }) {
  const [seed, setSeed] = useState(null)
  const [clientSeed, setClientSeed] = useState('')
  const [error, setError] = useState(null)
  const [busy, setBusy] = useState(false)
  const [revealed, setRevealed] = useState(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      const res = await api.seed()
      setSeed(res)
      setClientSeed(res.clientSeed || '')
    } catch (err) {
      setError(err)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const rotate = async (e) => {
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
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  const hashMatches = revealed ? sha256Hex(revealed.serverSeed) === revealed.serverSeedHash : false

  return (
    <section className='plate seed-panel'>
      <div className='panel-head'>
        <h2 className='panel-title'>Seeds</h2>
        <span className='muted small'>commit → play → reveal</span>
      </div>
      {!seed && !error && <Loading />}
      {seed && (
        <form className='form' onSubmit={rotate}>
          <Hash label='Current server seed hash (the commitment)' value={seed.serverSeedHash} />
          <div className='seed-row'>
            <label className='field seed-client'>
              <span className='field-label'>Client seed (yours to choose)</span>
              <div className='input-group'>
                <input className='input mono' value={clientSeed} onChange={(e) => setClientSeed(e.target.value)} spellCheck={false} autoComplete='off' maxLength={128} />
                <button type='button' className='btn btn-ghost btn-sm' onClick={() => setClientSeed(randomHex(8))}>Random</button>
              </div>
            </label>
            <div className='field seed-nonce'>
              <span className='field-label'>Next nonce</span>
              <span className='mono seed-nonce-value'>{seed.nonce}</span>
            </div>
          </div>
          <div className='form-actions'>
            <button type='submit' className='btn btn-primary' disabled={busy}>{busy ? 'Rotating…' : 'Rotate seed & reveal'}</button>
            <span className='muted small'>Reveals the current server seed so every spin made with it can be verified, then commits to a fresh one.</span>
          </div>
        </form>
      )}
      <ErrorNote error={error} onRetry={seed ? undefined : load} />
      {revealed && (
        <div className='revealed'>
          <div className='revealed-head'>
            <h3 className='panel-subtitle'>Revealed seed</h3>
            <Check ok={hashMatches}>SHA-256 of the seed matches its hash</Check>
          </div>
          <Hash label='Server seed' value={revealed.serverSeed} />
          <Hash label='Its hash (committed before your spins)' value={revealed.serverSeedHash} />
          <div className='revealed-meta small'>
            <span>Client seed <code>{revealed.clientSeed}</code></span>
            <span>Last nonce used <code>{revealed.lastNonce ?? '—'}</code></span>
          </div>
        </div>
      )}
    </section>
  )
}
