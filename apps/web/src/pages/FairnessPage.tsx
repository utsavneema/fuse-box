import { useCallback, useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { useLocation } from 'react-router'
import { MODEL, analyzeModel, sha256Hex, verifySpin } from '@fuse-box/slot-math'
import type { Model, ModelAnalysis, SpinResult } from '@fuse-box/slot-math'
import { api } from '../api/client.ts'
import type { ModelInfo } from '../api/types.ts'
import MiniGrid from '../components/MiniGrid.tsx'
import Paytable from '../components/Paytable.tsx'
import PaylinesLegend from '../components/PaylinesLegend.tsx'
import { SymbolIcon, symbolName } from '../components/Symbols.tsx'
import { Check, ErrorNote, Hash, Loading, Stat, checkNa, checksRow, note, noteDetails } from '../components/ui.tsx'
import type { UiError } from '../components/ui.tsx'
import { formatInt, formatMultiplier, formatPercent } from '../lib/format.ts'
import { lineById, lineColor, winningCells } from '../lib/lines.ts'
import type { VerifierForm } from '../lib/verify.ts'
import { btn, cx, field, fieldLabel, formActions, input, mono, page, pageHead, pageTitle, panelHead, panelTitle, panelTitleAlone, plate, swatch } from '../ui/styles.ts'

const span2 = 'col-span-2 upto-560:col-auto'
const step = 'relative [counter-increment:step] py-3 pr-3 pl-[46px] rounded-control bg-[rgba(0,0,0,0.25)] border border-rule text-[14px] text-[#c8ced4] [&_strong]:text-fg before:content-[counter(step)] before:absolute before:left-3 before:top-3 before:w-6 before:h-6 before:grid before:place-items-center before:rounded-full before:[font:600_12px/1_var(--font-mono)] before:text-amber-ink before:bg-amber before:shadow-[0_0_10px_rgba(255,179,0,0.35)]'

const EMPTY_FORM: VerifierForm = { serverSeed: '', serverSeedHash: '', clientSeed: '', nonce: '', stops: '', totalMultiplier: '' }

// Field-by-field so key order in the server's JSON cannot cause a false mismatch.
const modelMatches = (m: Model | null | undefined): boolean => {
  if (!m) return false
  const sameArray = (a: unknown, b: unknown[]) => Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((x, i) => x === b[i])
  return m.version === MODEL.version &&
    m.rows === MODEL.rows &&
    m.wild === MODEL.wild &&
    (Object.keys(MODEL.paytable) as Array<keyof Model['paytable']>).every((k) => m.paytable?.[k] === MODEL.paytable[k]) &&
    Object.keys(m.paytable || {}).length === Object.keys(MODEL.paytable).length &&
    Array.isArray(m.paylines) && m.paylines.length === MODEL.paylines.length &&
    MODEL.paylines.every((l) => { const s = m.paylines.find((x) => x.id === l.id); return s && sameArray(s.rows, l.rows) }) &&
    Array.isArray(m.reels) && m.reels.length === MODEL.reels.length &&
    MODEL.reels.every((reel, i) => sameArray(m.reels[i], reel))
}

function ReelStrips ({ reels, highlight }: { reels: string[][], highlight: number[] | null }) {
  return (
    <div className='grid grid-cols-3 gap-3 max-w-[560px]'>
      {reels.map((reel, i) => {
        const stop = highlight ? highlight[i] : null
        const visible = (idx: number) => stop !== null && stop !== undefined && [0, 1, 2].some((r) => (stop + r) % reel.length === idx)
        return (
          <div key={i}>
            <div className='text-[11px] font-bold tracking-[0.14em] uppercase text-muted text-center mb-1.5'>Reel {i + 1}</div>
            <ol className='list-none m-0 p-1 flex flex-col gap-0.5 bg-well border border-black rounded-control' start={0}>
              {reel.map((id, idx) => (
                <li key={idx} className={cx('flex items-center gap-2 px-1.5 py-0.5 rounded-sm [&>svg]:w-[30px] [&>svg]:h-[30px] [&>svg]:flex-none', visible(idx) && 'bg-[rgba(55,232,255,0.1)] shadow-[inset_0_0_0_1px_rgba(55,232,255,0.45)]')}>
                  <span className={cx(mono, 'w-[2.2ch] text-right text-[11px]', idx === stop ? 'text-cyan' : 'text-faint')}>{idx}</span>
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

interface ParsedInput {
  serverSeed: string
  clientSeed: string
  nonce: number
  stops: number[] | null
  totalMultiplier: number | null
  serverSeedHash: string | null
}

function parseForm (form: VerifierForm): { errors: string[], input: ParsedInput } {
  const errors: string[] = []
  const serverSeed = form.serverSeed.trim()
  const clientSeed = form.clientSeed.trim()
  if (!serverSeed) errors.push('Server seed is required.')
  if (!clientSeed) errors.push('Client seed is required.')
  const nonceText = form.nonce.trim()
  const nonce = Number(nonceText)
  if (!/^\d+$/.test(nonceText)) errors.push('Nonce must be a whole number.')

  let stops: number[] | null = null
  if (form.stops.trim()) {
    const parts = form.stops.split(/[\s,]+/).filter(Boolean)
    if (parts.length !== 3 || parts.some((p) => !/^\d+$/.test(p))) errors.push('Stops must be three whole numbers, like 4,17,22.')
    else stops = parts.map(Number)
  }

  let totalMultiplier: number | null = null
  if (form.totalMultiplier.trim()) {
    totalMultiplier = Number(form.totalMultiplier.trim().replace(/[x×]$/i, ''))
    if (!Number.isFinite(totalMultiplier)) errors.push('Total multiplier must be a number.')
  }

  const serverSeedHash = form.serverSeedHash.trim().toLowerCase() || null
  return { errors, input: { serverSeed, clientSeed, nonce, stops, totalMultiplier, serverSeedHash } }
}

interface VerifierResult {
  input: ParsedInput
  computedHash: string
  hashOk: boolean | null
  stopsOk: boolean | null
  payOk: boolean | null
  computed: SpinResult
}

function Verifier ({ prefill, onComputed }: { prefill: VerifierForm | null, onComputed: (stops: number[] | null) => void }) {
  const [form, setForm] = useState<VerifierForm>(() => ({ ...EMPTY_FORM, ...(prefill || {}) }))
  const [errors, setErrors] = useState<string[]>([])
  const [result, setResult] = useState<VerifierResult | null>(null)

  const set = (key: keyof VerifierForm) => (e: ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.value }))

  const run = useCallback((f: VerifierForm) => {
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

  const submit = (e: FormEvent) => {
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
    <div className='flex flex-col gap-3.5'>
      <form className='grid grid-cols-2 gap-y-3 gap-x-3.5 upto-560:grid-cols-[minmax(0,1fr)]' onSubmit={submit}>
        <label className={cx(field, span2)}>
          <span className={fieldLabel}>Server seed (revealed)</span>
          <input className={cx(input, mono)} value={form.serverSeed} onChange={set('serverSeed')} spellCheck={false} autoComplete='off' />
        </label>
        <label className={cx(field, span2)}>
          <span className={fieldLabel}>Server seed hash (committed) <small className='text-muted'>optional</small></span>
          <input className={cx(input, mono)} value={form.serverSeedHash} onChange={set('serverSeedHash')} spellCheck={false} autoComplete='off' />
        </label>
        <label className={field}>
          <span className={fieldLabel}>Client seed</span>
          <input className={cx(input, mono)} value={form.clientSeed} onChange={set('clientSeed')} spellCheck={false} autoComplete='off' />
        </label>
        <label className={field}>
          <span className={fieldLabel}>Nonce</span>
          <input className={cx(input, mono)} inputMode='numeric' value={form.nonce} onChange={set('nonce')} autoComplete='off' />
        </label>
        <label className={field}>
          <span className={fieldLabel}>Stops a,b,c <small className='text-muted'>optional</small></span>
          <input className={cx(input, mono)} value={form.stops} onChange={set('stops')} placeholder='4,17,22' autoComplete='off' />
        </label>
        <label className={field}>
          <span className={fieldLabel}>Total multiplier <small className='text-muted'>optional</small></span>
          <input className={cx(input, mono)} inputMode='decimal' value={form.totalMultiplier} onChange={set('totalMultiplier')} placeholder='0' autoComplete='off' />
        </label>
        <div className={cx(formActions, span2)}>
          <button type='submit' className={btn('primary')}>Verify in this browser</button>
          <button type='button' className={btn('ghost')} onClick={reset}>Clear</button>
        </div>
      </form>

      {errors.length > 0 && (
        <div className={note('error')} role='alert'>
          <ul className={noteDetails}>{errors.map((e) => <li key={e}>{e}</li>)}</ul>
        </div>
      )}

      {result && (
        <div className='flex flex-col gap-3.5 p-3.5 rounded-control bg-well border border-rule' aria-live='polite'>
          <div className={checksRow}>
            {result.hashOk === null ? <span className={checkNa}>Hash not given</span> : <Check ok={result.hashOk}>SHA-256(server seed) = committed hash</Check>}
            {result.stopsOk === null ? <span className={checkNa}>Stops not given</span> : <Check ok={result.stopsOk}>Stops match</Check>}
            {result.payOk === null ? <span className={checkNa}>Multiplier not given</span> : <Check ok={result.payOk}>Total multiplier matches</Check>}
          </div>
          <div className='flex flex-wrap gap-[18px] items-start'>
            <MiniGrid grid={result.computed.grid} win={winningCells(result.computed.wins)} size='md' />
            <div className='flex-[1_1_240px] min-w-0 flex flex-col gap-2'>
              <div><span className='text-muted text-[13px]'>Computed stops</span> <span className={mono}>{result.computed.stops.join(', ')}</span></div>
              <div><span className='text-muted text-[13px]'>Total multiplier</span> <span className={mono}>{formatMultiplier(result.computed.totalMultiplier)}</span></div>
              {result.computed.wins.length > 0
                ? (
                  <ul className='list-none m-0 p-0 flex flex-col gap-1 text-[14px]'>
                    {result.computed.wins.map((w) => (
                      <li key={w.line} className='flex items-center gap-2' style={{ '--line': lineColor(w.line) }}>
                        <span className={swatch} aria-hidden='true' />
                        Line {w.line} {lineById(w.line)?.name} · {symbolName(w.symbol)} · <span className={mono}>{formatMultiplier(w.multiplier)}</span>
                      </li>
                    ))}
                  </ul>
                  )
                : <div className='text-muted text-[13px]'>No line closes.</div>}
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
  const [prefill] = useState<VerifierForm | null>(() => (location.state as { verify?: VerifierForm } | null)?.verify || null)
  const [info, setInfo] = useState<ModelInfo | null>(null)
  const [error, setError] = useState<UiError | null>(null)
  const [local, setLocal] = useState<(ModelAnalysis & { ms: number }) | null>(null)
  const [computing, setComputing] = useState(false)
  const [highlight, setHighlight] = useState<number[] | null>(null)

  const load = useCallback(async () => {
    setError(null)
    try {
      setInfo(await api.slotModel())
    } catch (err) {
      setError(err as UiError)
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
    <div className={page}>
      <div className={pageHead}>
        <div>
          <h1 className={pageTitle}>Fairness</h1>
          <p className='text-muted'>You don't have to trust the reels. Everything here can be checked in your browser.</p>
        </div>
      </div>

      <section className={plate}>
        <h2 className={panelTitleAlone}>How a spin is decided</h2>
        <ol className='m-0 p-0 list-none [counter-reset:step] grid grid-cols-[repeat(auto-fit,minmax(min(230px,100%),1fr))] gap-3'>
          <li className={step}>
            <strong>Commit.</strong> Before you spin, the server picks a secret <em>server seed</em> and shows you only its SHA-256 hash.
            The hash locks the seed in: it can't be swapped later without the hash changing.
          </li>
          <li className={step}>
            <strong>Spin.</strong> Each reel's stop comes from <code>HMAC-SHA256(serverSeed, "clientSeed:nonce:reel")</code>. You choose the
            client seed, and the nonce counts your spins, so neither side controls the result alone.
          </li>
          <li className={step}>
            <strong>Reveal.</strong> When you rotate your seed, the old server seed is revealed. Hash it, recompute any spin, and compare.
            The verifier below runs the exact code the server uses.
          </li>
          <li className={step}>
            <strong>Exact odds.</strong> The return to player isn't estimated from a simulation: all 30 × 30 × 30 = 27,000 reel combinations
            are evaluated, so the RTP is an exact fraction.
          </li>
        </ol>
      </section>

      <section className={plate}>
        <div className={panelHead}>
          <h2 className={panelTitle}>The numbers</h2>
          <span className={cx('text-muted text-[13px]', mono)}>{model.version}</span>
        </div>
        <ErrorNote error={error} onRetry={load} />
        {!stats && !error && <Loading />}
        {stats && (
          <div className='grid grid-cols-[repeat(auto-fill,minmax(min(170px,100%),1fr))] gap-3 *:p-3 *:bg-well *:border *:border-rule *:rounded-control'>
            <Stat label='Return to player' value={formatPercent(stats.rtp, 4)} sub={`${formatInt(stats.totalReturn)} / ${formatInt(stats.combinations)}`} tone='amber' />
            <Stat label='Hit frequency' value={formatPercent(stats.hitFrequency)} sub='spins where any line pays' />
            <Stat label='Profitable spins' value={formatPercent(stats.profitableFrequency)} sub='pay more than the stake' />
            <Stat label='Max win' value={formatMultiplier(stats.maxMultiplier)} sub='× stake' />
            <Stat label='Std deviation' value={Number(stats.standardDeviation).toFixed(2)} sub='× stake, per spin' />
            <Stat label='Combinations' value={formatInt(stats.combinations)} sub='every one evaluated' />
          </div>
        )}
        <div className='mt-3.5 flex flex-wrap items-center gap-y-2.5 gap-x-3.5'>
          {matches !== null && <Check ok={matches}>{matches ? 'The model the server publishes matches the one this verifier runs' : 'The server publishes a different model from the one this verifier runs'}</Check>}
          <button type='button' className={btn('ghost', 'sm')} onClick={recompute} disabled={computing}>
            {computing ? 'Computing…' : 'Recompute all 27,000 in this browser'}
          </button>
          {local && (
            <span className='text-[13px]'>
              RTP <span className={mono}>{formatInt(local.totalReturn)} / {formatInt(local.combinations)} = {formatPercent(local.rtp, 4)}</span>
              {' '}in {local.ms} ms
              {stats && <> — {local.totalReturn === stats.totalReturn && local.combinations === stats.combinations ? <span className='text-win'>matches the server ✓</span> : <span className='text-lose'>differs from the server ✗</span>}</>}
            </span>
          )}
        </div>
      </section>

      <div className='grid grid-cols-[minmax(0,1fr)] gap-[18px] min-[900px]:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]'>
        <section className={plate}>
          <h2 className={panelTitleAlone}>Paytable & symbol counts</h2>
          <Paytable model={model} withCounts />
          <p className='text-muted text-[13px] mt-2.5'>Three on a line pay the multiple shown × total stake. FUSE is wild and substitutes for any symbol.</p>
        </section>
        <section className={cx(plate, '[&_ul]:max-w-[460px]')}>
          <h2 className={panelTitleAlone}>Paylines</h2>
          <PaylinesLegend />
          <p className='text-muted text-[13px] mt-2.5'>Each line reads one row per reel (row 0 is the top). Wins on different lines add up.</p>
        </section>
      </div>

      <section className={plate}>
        <div className={panelHead}>
          <h2 className={panelTitle}>Verify a spin</h2>
          <span className='text-muted text-[13px]'>runs <code>verifySpin</code> from the shared maths package</span>
        </div>
        <Verifier prefill={prefill} onComputed={setHighlight} />
      </section>

      <section className={plate}>
        <div className={panelHead}>
          <h2 className={panelTitle}>Reel strips</h2>
          <span className='text-muted text-[13px]'>{highlight ? 'Highlighted: the three rows your verified spin shows' : 'The stop is the top visible row; the next two follow, wrapping at 30'}</span>
        </div>
        <ReelStrips reels={model.reels || MODEL.reels} highlight={highlight} />
      </section>
    </div>
  )
}
