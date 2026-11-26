import { useCallback, useEffect, useState } from 'react'
import { useLocation } from 'react-router'
import { MODEL, analyzeModel, sha256Hex, verifySpin } from '@fuse-box/slot-math'
import { api } from '../api/client.js'
import MiniGrid from '../components/MiniGrid.jsx'
import Paytable from '../components/Paytable.jsx'
import PaylinesLegend from '../components/PaylinesLegend.jsx'
import { SymbolIcon, symbolName } from '../components/Symbols.jsx'
import { Check, ErrorNote, Hash, Loading, Stat } from '../components/ui.jsx'
import { formatInt, formatMultiplier, formatPercent } from '../lib/format.js'
import { lineById, lineColor, winningCells } from '../lib/lines.js'

const EMPTY_FORM = { serverSeed: '', serverSeedHash: '', clientSeed: '', nonce: '', stops: '', totalMultiplier: '' }

// Field-by-field so key order in the server's JSON cannot cause a false mismatch.
const modelMatches = (m) => {
  if (!m) return false
  const sameArray = (a, b) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => x === b[i])
  return m.version === MODEL.version &&
    m.rows === MODEL.rows &&
    m.wild === MODEL.wild &&
    Object.keys(MODEL.paytable).every((k) => m.paytable?.[k] === MODEL.paytable[k]) &&
    Object.keys(m.paytable || {}).length === Object.keys(MODEL.paytable).length &&
    Array.isArray(m.paylines) && m.paylines.length === MODEL.paylines.length &&
    MODEL.paylines.every((l) => { const s = m.paylines.find((x) => x.id === l.id); return s && sameArray(s.rows, l.rows) }) &&
    Array.isArray(m.reels) && m.reels.length === MODEL.reels.length &&
    MODEL.reels.every((reel, i) => sameArray(m.reels[i], reel))
}

function ReelStrips ({ reels, highlight }) {
  return (
    <div className='strips'>
      {reels.map((reel, i) => {
        const stop = highlight ? highlight[i] : null
        const visible = (idx) => stop !== null && stop !== undefined && [0, 1, 2].some((r) => (stop + r) % reel.length === idx)
        return (
          <div className='strip-col' key={i}>
            <div className='strip-head'>Reel {i + 1}</div>
            <ol className='strip-list' start={0}>
              {reel.map((id, idx) => (
                <li key={idx} className={`strip-cell${visible(idx) ? ' is-visible' : ''}${idx === stop ? ' is-stop' : ''}`}>
                  <span className='strip-idx mono'>{idx}</span>
                  <SymbolIcon id={id} label={symbolName(id)} />
                </li>
              ))}
            </ol>
          </div>
        )
      })}
    </div>
  )
}

function parseForm (form) {
  const errors = []
  const serverSeed = form.serverSeed.trim()
  const clientSeed = form.clientSeed.trim()
  if (!serverSeed) errors.push('Server seed is required.')
  if (!clientSeed) errors.push('Client seed is required.')
  const nonceText = form.nonce.trim()
  const nonce = Number(nonceText)
  if (!/^\d+$/.test(nonceText)) errors.push('Nonce must be a whole number.')

  let stops = null
  if (form.stops.trim()) {
    const parts = form.stops.split(/[\s,]+/).filter(Boolean)
    if (parts.length !== 3 || parts.some((p) => !/^\d+$/.test(p))) errors.push('Stops must be three whole numbers, like 4,17,22.')
    else stops = parts.map(Number)
  }

  let totalMultiplier = null
  if (form.totalMultiplier.trim()) {
    totalMultiplier = Number(form.totalMultiplier.trim().replace(/[x×]$/i, ''))
    if (!Number.isFinite(totalMultiplier)) errors.push('Total multiplier must be a number.')
  }

  const serverSeedHash = form.serverSeedHash.trim().toLowerCase() || null
  return { errors, input: { serverSeed, clientSeed, nonce, stops, totalMultiplier, serverSeedHash } }
}

function Verifier ({ prefill, onComputed }) {
  const [form, setForm] = useState(() => ({ ...EMPTY_FORM, ...(prefill || {}) }))
  const [errors, setErrors] = useState([])
  const [result, setResult] = useState(null)

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const run = useCallback((f) => {
    const { errors: errs, input } = parseForm(f)
    setErrors(errs)
    if (errs.length) {
      setResult(null)
      onComputed(null)
      return
    }
    // Missing optional fields are passed as values that cannot match, then reported as "not given".
    const r = verifySpin({
      serverSeed: input.serverSeed,
      serverSeedHash: input.serverSeedHash ?? '',
      clientSeed: input.clientSeed,
      nonce: input.nonce,
      stops: input.stops ?? [],
      totalMultiplier: input.totalMultiplier ?? Number.NaN
    })
    setResult({
      input,
      computedHash: sha256Hex(input.serverSeed),
      hashOk: input.serverSeedHash ? r.hashOk : null,
      stopsOk: input.stops ? r.stopsOk : null,
      payOk: input.totalMultiplier !== null ? r.payOk : null,
      computed: r.computed
    })
    onComputed(r.computed.stops)
  }, [onComputed])

  // A spin handed over from History is verified straight away.
  useEffect(() => {
    if (prefill) run({ ...EMPTY_FORM, ...prefill })
  }, [prefill, run])

  const submit = (e) => {
    e.preventDefault()
    run(form)
  }

  const reset = () => {
    setForm(EMPTY_FORM)
    setErrors([])
    setResult(null)
    onComputed(null)
  }

  return (
    <div className='verifier'>
      <form className='form verifier-form' onSubmit={submit}>
        <label className='field span-2'>
          <span className='field-label'>Server seed (revealed)</span>
          <input className='input mono' value={form.serverSeed} onChange={set('serverSeed')} spellCheck={false} autoComplete='off' />
        </label>
        <label className='field span-2'>
          <span className='field-label'>Server seed hash (committed) <small className='muted'>optional</small></span>
          <input className='input mono' value={form.serverSeedHash} onChange={set('serverSeedHash')} spellCheck={false} autoComplete='off' />
        </label>
        <label className='field'>
          <span className='field-label'>Client seed</span>
          <input className='input mono' value={form.clientSeed} onChange={set('clientSeed')} spellCheck={false} autoComplete='off' />
        </label>
        <label className='field'>
          <span className='field-label'>Nonce</span>
          <input className='input mono' inputMode='numeric' value={form.nonce} onChange={set('nonce')} autoComplete='off' />
        </label>
        <label className='field'>
          <span className='field-label'>Stops a,b,c <small className='muted'>optional</small></span>
          <input className='input mono' value={form.stops} onChange={set('stops')} placeholder='4,17,22' autoComplete='off' />
        </label>
        <label className='field'>
          <span className='field-label'>Total multiplier <small className='muted'>optional</small></span>
          <input className='input mono' inputMode='decimal' value={form.totalMultiplier} onChange={set('totalMultiplier')} placeholder='0' autoComplete='off' />
        </label>
        <div className='form-actions span-2'>
          <button type='submit' className='btn btn-primary'>Verify in this browser</button>
          <button type='button' className='btn btn-ghost' onClick={reset}>Clear</button>
        </div>
      </form>

      {errors.length > 0 && (
        <div className='note note-error' role='alert'>
          <ul className='note-details'>{errors.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}

      {result && (
        <div className='verifier-result' aria-live='polite'>
          <div className='checks'>
            {result.hashOk === null ? <span className='check check-na'>Hash not given</span> : <Check ok={result.hashOk}>SHA-256(server seed) = committed hash</Check>}
            {result.stopsOk === null ? <span className='check check-na'>Stops not given</span> : <Check ok={result.stopsOk}>Stops match</Check>}
            {result.payOk === null ? <span className='check check-na'>Multiplier not given</span> : <Check ok={result.payOk}>Total multiplier matches</Check>}
          </div>
          <div className='verifier-out'>
            <MiniGrid grid={result.computed.grid} win={winningCells(result.computed.wins)} size='md' />
            <div className='verifier-facts'>
              <div><span className='muted small'>Computed stops</span> <span className='mono'>{result.computed.stops.join(', ')}</span></div>
              <div><span className='muted small'>Total multiplier</span> <span className='mono'>{formatMultiplier(result.computed.totalMultiplier)}</span></div>
              {result.computed.wins.length > 0
                ? (
                  <ul className='verifier-wins'>
                    {result.computed.wins.map((w) => (
                      <li key={w.line} style={{ '--line': lineColor(w.line) }}>
                        <span className='swatch' aria-hidden='true' />
                        Line {w.line} {lineById(w.line)?.name} · {symbolName(w.symbol)} · <span className='mono'>{formatMultiplier(w.multiplier)}</span>
                      </li>
                    ))}
                  </ul>
                  )
                : <div className='muted small'>No line closes.</div>}
              <Hash label='SHA-256 of the server seed' value={result.computedHash} />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default function FairnessPage () {
  const location = useLocation()
  const [prefill] = useState(() => location.state?.verify || null)
  const [info, setInfo] = useState(null)
  const [error, setError] = useState(null)
  const [local, setLocal] = useState(null)
  const [computing, setComputing] = useState(false)
  const [highlight, setHighlight] = useState(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      setInfo(await api.slotModel())
    } catch (err) {
      setError(err)
    }
  }, [])

  useEffect(() => { load() }, [load])

  const recompute = () => {
    setComputing(true)
    // Yield a frame so "Computing…" paints before the 27,000-combination walk blocks the thread.
    setTimeout(() => {
      const t0 = performance.now()
      const a = analyzeModel(MODEL)
      setLocal({ ...a, ms: Math.round(performance.now() - t0) })
      setComputing(false)
    }, 30)
  }

  const stats = info?.stats
  const model = info?.model || MODEL
  const matches = info ? modelMatches(info.model) : null

  return (
    <div className='page fairness-page'>
      <div className='page-head'>
        <div>
          <h1 className='page-title'>Fairness</h1>
          <p className='muted'>You don't have to trust the reels. Everything here can be checked in your browser.</p>
        </div>
      </div>

      <section className='plate'>
        <h2 className='panel-title'>How a spin is decided</h2>
        <ol className='steps'>
          <li>
            <strong>Commit.</strong> Before you spin, the server picks a secret <em>server seed</em> and shows you only its SHA-256 hash.
            The hash locks the seed in: it can't be swapped later without the hash changing.
          </li>
          <li>
            <strong>Spin.</strong> Each reel's stop comes from <code>HMAC-SHA256(serverSeed, "clientSeed:nonce:reel")</code>. You choose the
            client seed, and the nonce counts your spins, so neither side controls the result alone.
          </li>
          <li>
            <strong>Reveal.</strong> When you rotate your seed, the old server seed is revealed. Hash it, recompute any spin, and compare.
            The verifier below runs the exact code the server uses.
          </li>
          <li>
            <strong>Exact odds.</strong> The return to player isn't estimated from a simulation: all 30 × 30 × 30 = 27,000 reel combinations
            are evaluated, so the RTP is an exact fraction.
          </li>
        </ol>
      </section>

      <section className='plate'>
        <div className='panel-head'>
          <h2 className='panel-title'>The numbers</h2>
          <span className='muted small mono'>{model.version}</span>
        </div>
        <ErrorNote error={error} onRetry={load} />
        {!stats && !error && <Loading />}
        {stats && (
          <div className='stat-grid'>
            <Stat label='Return to player' value={formatPercent(stats.rtp, 4)} sub={`${formatInt(stats.totalReturn)} / ${formatInt(stats.combinations)}`} tone='amber' />
            <Stat label='Hit frequency' value={formatPercent(stats.hitFrequency)} sub='spins where any line pays' />
            <Stat label='Profitable spins' value={formatPercent(stats.profitableFrequency)} sub='pay more than the stake' />
            <Stat label='Max win' value={formatMultiplier(stats.maxMultiplier)} sub='× stake' />
            <Stat label='Std deviation' value={Number(stats.standardDeviation).toFixed(2)} sub='× stake, per spin' />
            <Stat label='Combinations' value={formatInt(stats.combinations)} sub='every one evaluated' />
          </div>
        )}
        <div className='model-check'>
          {matches !== null && <Check ok={matches}>{matches ? 'The model the server publishes matches the one this verifier runs' : 'The server publishes a different model from the one this verifier runs'}</Check>}
          <button type='button' className='btn btn-ghost btn-sm' onClick={recompute} disabled={computing}>
            {computing ? 'Computing…' : 'Recompute all 27,000 in this browser'}
          </button>
          {local && (
            <span className='small'>
              RTP <span className='mono'>{formatInt(local.totalReturn)} / {formatInt(local.combinations)} = {formatPercent(local.rtp, 4)}</span>
              {' '}in {local.ms} ms
              {stats && <> — {local.totalReturn === stats.totalReturn && local.combinations === stats.combinations ? <span className='text-win'>matches the server ✓</span> : <span className='text-lose'>differs from the server ✗</span>}</>}
            </span>
          )}
        </div>
      </section>

      <div className='two-col'>
        <section className='plate'>
          <h2 className='panel-title'>Paytable & symbol counts</h2>
          <Paytable model={model} withCounts />
          <p className='muted small pt-foot'>Three on a line pay the multiple shown × total stake. FUSE is wild and substitutes for any symbol.</p>
        </section>
        <section className='plate'>
          <h2 className='panel-title'>Paylines</h2>
          <PaylinesLegend />
          <p className='muted small pt-foot'>Each line reads one row per reel (row 0 is the top). Wins on different lines add up.</p>
        </section>
      </div>

      <section className='plate'>
        <div className='panel-head'>
          <h2 className='panel-title'>Verify a spin</h2>
          <span className='muted small'>runs <code>verifySpin</code> from the shared maths package</span>
        </div>
        <Verifier prefill={prefill} onComputed={setHighlight} />
      </section>

      <section className='plate'>
        <div className='panel-head'>
          <h2 className='panel-title'>Reel strips</h2>
          <span className='muted small'>{highlight ? 'Highlighted: the three rows your verified spin shows' : 'The stop is the top visible row; the next two follow, wrapping at 30'}</span>
        </div>
        <ReelStrips reels={model.reels || MODEL.reels} highlight={highlight} />
      </section>
    </div>
  )
}
