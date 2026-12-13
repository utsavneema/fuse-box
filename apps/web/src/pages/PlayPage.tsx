import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { MODEL, REELS, gridFromStops } from '@fuse-box/slot-math'
import { api } from '../api/client.ts'
import type { ApiError } from '../api/client.ts'
import type { ModelInfo, Spin, SpinResponse, SpinWin } from '../api/types.ts'
import { useAuth } from '../context/AuthContext.tsx'
import ReelWindow from '../components/ReelWindow.tsx'
import type { Phase } from '../components/ReelWindow.tsx'
import MiniGrid from '../components/MiniGrid.tsx'
import Paytable from '../components/Paytable.tsx'
import PaylinesLegend from '../components/PaylinesLegend.tsx'
import { SymbolIcon, symbolName } from '../components/Symbols.tsx'
import { ErrorNote, Notice } from '../components/ui.tsx'
import type { UiError } from '../components/ui.tsx'
import { useReels } from '../hooks/useReels.ts'
import { useReducedMotion } from '../hooks/useReducedMotion.ts'
import { useCountUp } from '../hooks/useCountUp.ts'
import { formatCredits, formatMultiplier, formatPercent, formatTime, minorToInput, parseCredits } from '../lib/format.ts'
import { lineById, lineColor, winningCells } from '../lib/lines.ts'
import { chip, cx, fieldLabel, inputBase, link, mono, panelHead, panelTitle, panelTitleAlone, swatch } from '../ui/styles.ts'

const readout = 'min-h-[66px] flex items-center justify-center flex-wrap gap-x-4 gap-y-1.5 px-3.5 py-2.5 text-center bg-[linear-gradient(180deg,#050708,#0a0d0f)] border border-black rounded-control shadow-[inset_0_2px_10px_rgba(0,0,0,0.9),0_1px_0_rgba(255,255,255,0.05)] font-mono'
const readoutLabel = 'font-ui font-bold text-[13px] tracking-[0.24em] uppercase'
const readoutHint = 'text-[13px] text-faint'
const sidePanel = 'plate p-4'
// An industrial push-button inside a hazard-striped guard ring (the guard-ring utility).
const spinBtn = 'guard-ring relative w-[118px] h-[118px] rounded-full grid place-items-center border-[6px] border-[#1a1d21] bg-[radial-gradient(circle_at_50%_32%,#ffe08a,var(--color-amber)_48%,#c27f00_100%)] text-amber-ink font-ui font-bold uppercase text-center leading-[1.05] cursor-pointer shadow-[0_0_0_4px_#101215,0_6px_0_4px_#08090b,0_14px_28px_rgba(0,0,0,0.55),inset_0_-6px_10px_rgba(120,70,0,0.45),inset_0_4px_6px_rgba(255,255,255,0.35)] [transition:transform_0.08s,filter_0.2s] [-webkit-tap-highlight-color:transparent] not-disabled:hover:[filter:brightness(1.06)] not-disabled:active:[transform:translateY(4px)] disabled:cursor-not-allowed'

const REEL_LENGTH = REELS[0].length
// Resting picture before the first spin: shows the wild without lining up a win.
const IDLE_STOPS = [15, 0, 0]
const BET_KEY = 'fusebox.bet'
const DEFAULT_BET = 100

const readStoredBet = (): string => {
  try {
    return window.localStorage.getItem(BET_KEY) || ''
  } catch {
    return ''
  }
}

const storeBet = (text: string) => {
  try {
    window.localStorage.setItem(BET_KEY, text)
  } catch {
    // Remembering the stake is a convenience only.
  }
}

const sameGrid = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)

const isTypingTarget = (el: EventTarget | null) => Boolean(el && (el as Element).closest && (el as Element).closest('input, textarea, select, button, a, [contenteditable]:not([contenteditable="false"]), [role="button"]'))

function Readout ({ phase, result, reducedMotion }: { phase: Phase, result: Spin | null, reducedMotion: boolean }) {
  const payout = phase === 'result' && result ? Number(result.payout) || 0 : 0
  const mult = result ? Number(result.totalMultiplier) || 0 : 0
  const duration = mult >= 20 ? 1900 : mult >= 5 ? 1250 : 800
  const shown = useCountUp(payout, { duration, instant: reducedMotion, key: result?.id })

  if (phase === 'spinning') {
    return (
      <div className={readout}>
        <span className={cx(readoutLabel, 'text-muted')}>Routing current</span>
        <span className='inline-flex gap-[5px]' aria-hidden='true'><i className='w-1.5 h-1.5 rounded-full bg-amber animate-blink' /><i className='w-1.5 h-1.5 rounded-full bg-amber animate-blink [animation-delay:0.15s]' /><i className='w-1.5 h-1.5 rounded-full bg-amber animate-blink [animation-delay:0.3s]' /></span>
      </div>
    )
  }
  if (phase !== 'result' || !result) {
    return (
      <div className={readout}>
        <span className={cx(readoutLabel, 'text-muted')}>Ready</span>
        <span className={readoutHint}>Set a stake and close the circuit</span>
      </div>
    )
  }
  if (payout > 0) {
    return (
      <div className={cx(readout, mult >= 20 && 'animate-overload')}>
        <span className={cx(readoutLabel, 'text-cyan [text-shadow:0_0_10px_rgba(55,232,255,0.7)]')}>Circuit closed</span>
        <span className={cx(mono, 'text-[30px] font-semibold leading-[1.1] text-[#eafdff] [text-shadow:0_0_14px_rgba(55,232,255,0.75)] upto-560:text-[26px]')}>+{formatCredits(shown)}</span>
        <span className={cx(mono, 'text-[18px] text-amber-2')}>{formatMultiplier(mult)}<small className='text-[12px] text-[#8a6a1a]'> total</small></span>
      </div>
    )
  }
  return (
    <div className={readout}>
      <span className={cx(readoutLabel, 'text-[#59616a]')}>No circuit</span>
      <span className={readoutHint}>Stake {formatCredits(result.amount)} — try again</span>
    </div>
  )
}

function WinBreakdown ({ wins }: { wins: SpinWin[] }) {
  if (!wins.length) return null
  return (
    <ul className='list-none m-0 p-0 flex flex-col gap-1.5' aria-label='Winning lines'>
      {wins.map((w) => {
        const line = lineById(w.line)
        return (
          <li key={w.line} className='grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_auto_auto] items-center gap-2.5 px-2.5 py-1.5 rounded-control bg-[rgba(0,0,0,0.3)] [border-left:3px_solid_var(--line)] text-[14px] upto-520:grid-cols-[minmax(0,1fr)_auto] upto-520:gap-x-2.5 upto-520:gap-y-1' style={{ '--line': lineColor(w.line) }}>
            <span className='inline-flex items-center gap-2 min-w-0'><span className={swatch} aria-hidden='true' />Line {w.line}{line ? ` · ${line.name}` : ''}</span>
            <span className='inline-flex items-center gap-1.5 min-w-0 [&>svg]:w-6 [&>svg]:h-6 [&>svg]:flex-none'>
              <SymbolIcon id={w.symbol} />
              <span>{symbolName(w.symbol)}{w.wilds > 0 && w.symbol !== MODEL.wild ? <small className='text-muted'> +{w.wilds} wild</small> : null}</span>
            </span>
            <span className={cx(mono, 'text-amber-2')}>{formatMultiplier(w.multiplier)}</span>
            <span className={cx(mono, 'text-win')}>+{formatCredits(w.payout)}</span>
          </li>
        )
      })}
    </ul>
  )
}

function RecentSpins ({ spins, loading, error, onRetry, signedIn }: { spins: Spin[], loading: boolean, error: UiError | null, onRetry: () => void, signedIn: boolean }) {
  if (!signedIn) return <p className='text-muted text-[13px]'>Log in to see your spins here.</p>
  if (error) return <ErrorNote error={error} onRetry={onRetry} />
  if (loading && !spins.length) return <p className='text-muted text-[13px]'>Loading…</p>
  if (!spins.length) return <p className='text-muted text-[13px]'>No spins yet. Your last ten will show up here.</p>
  return (
    <ul className='list-none m-0 p-0 flex flex-col gap-1.5'>
      {spins.map((s) => (
        <li key={s.id} className={cx('grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2.5 px-2 py-1.5 rounded-control bg-[rgba(0,0,0,0.25)] border', s.payout > 0 ? 'border-[rgba(55,232,255,0.25)]' : 'border-transparent')}>
          <MiniGrid grid={s.grid} win={winningCells(s.wins)} size='xs' />
          <span className='flex flex-col min-w-0'>
            <span className='text-muted text-[13px]'>{formatTime(s.createdAt)}</span>
            <span className={cx(mono, 'text-[13px]')}>stake {formatCredits(s.amount)}</span>
          </span>
          <span className='flex flex-col min-w-0 items-end'>
            <span className={cx(mono, 'text-amber-2')}>{s.totalMultiplier > 0 ? formatMultiplier(s.totalMultiplier) : '—'}</span>
            <span className={cx(mono, 'text-[13px]', s.payout > 0 ? 'text-win' : 'text-muted')}>{s.payout > 0 ? `+${formatCredits(s.payout)}` : '0.00'}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

export default function PlayPage () {
  const { user, status, balance, setBalance, refreshBalance } = useAuth()
  const reducedMotion = useReducedMotion()

  const [info, setInfo] = useState<ModelInfo | null>(null) // GET /slots/model
  const [infoError, setInfoError] = useState<UiError | null>(null)
  const [betText, setBetText] = useState(readStoredBet)
  const [phase, setPhase] = useState<Phase>('idle') // idle | spinning | result
  const [result, setResult] = useState<Spin | null>(null)
  const [landed, setLanded] = useState(IDLE_STOPS)
  const [spinError, setSpinError] = useState<UiError | null>(null)
  const [mismatch, setMismatch] = useState<Spin | null>(null)
  const [announce, setAnnounce] = useState('')
  const [recent, setRecent] = useState<Spin[]>([])
  const [recentLoading, setRecentLoading] = useState(false)
  const [recentError, setRecentError] = useState<UiError | null>(null)

  const mounted = useRef(true)
  const busy = useRef(false)
  const hasSpun = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  const reelBoxes = useRef<Array<HTMLDivElement | null>>([])
  const reelBoxRef = useCallback((i: number) => (el: HTMLDivElement | null) => { reelBoxes.current[i] = el }, [])
  const onReelStop = useCallback((i: number) => {
    const el = reelBoxes.current[i]
    if (!el) return
    el.classList.remove('just-stopped')
    void el.offsetWidth // restart the CSS animation
    el.classList.add('just-stopped')
  }, [])

  const reels = useReels({ reelLength: REEL_LENGTH, initialStops: IDLE_STOPS, reducedMotion, onReelStop })

  const settings = info?.settings || null
  const stats = info?.stats || null
  const enabled = settings ? settings.enabled !== false : true

  const loadInfo = useCallback(async () => {
    try {
      const res = await api.slotModel()
      if (!mounted.current) return
      setInfo(res)
      setInfoError(null)
    } catch (err) {
      if (mounted.current) setInfoError(err as UiError)
    }
  }, [])

  useEffect(() => { loadInfo() }, [loadInfo])

  // Default the stake once the limits are known, unless the player already has one.
  useEffect(() => {
    if (!settings) return
    setBetText((text) => {
      if (parseCredits(text) !== null) return text
      return minorToInput(Math.min(settings.maxBet, Math.max(settings.minBet, DEFAULT_BET)))
    })
  }, [settings])

  useEffect(() => { if (parseCredits(betText) !== null) storeBet(betText) }, [betText])

  const loadRecent = useCallback(async () => {
    setRecentLoading(true)
    try {
      const res = await api.spins({ limit: 10 })
      if (!mounted.current) return
      const list = res.spins || []
      setRecent(list)
      setRecentError(null)
      // Before the first spin on this visit, rest the reels on the player's last result.
      if (!hasSpun.current && list[0] && Array.isArray(list[0].stops)) {
        reels.setStops(list[0].stops)
        setLanded(list[0].stops)
      }
    } catch (err) {
      if (mounted.current) setRecentError(err as UiError)
    } finally {
      if (mounted.current) setRecentLoading(false)
    }
  }, [reels])

  useEffect(() => {
    if (user) loadRecent()
    else setRecent([])
  }, [user, loadRecent])

  const minBet = settings?.minBet as number
  const maxBet = settings?.maxBet as number
  const clamp = (x: number) => Math.min(maxBet, Math.max(minBet, x))
  const adjust = (fn: (x: number) => number) => {
    if (!settings) return
    const current = parseCredits(betText) ?? minBet
    setBetText(minorToInput(clamp(fn(current))))
    setSpinError(null)
  }

  const validate = (amount: number | null) => {
    if (amount === null || amount <= 0) return 'Enter a stake in credits, for example 1.00.'
    if (settings && !enabled) return 'The game is switched off right now.'
    if (settings && amount < settings.minBet) return `The minimum stake is ${formatCredits(settings.minBet)}.`
    if (settings && amount > settings.maxBet) return `The maximum stake is ${formatCredits(settings.maxBet)}.`
    if (typeof balance === 'number' && amount > balance) return 'Not enough credits for that stake. Top up from the faucet in your Wallet.'
    return null
  }

  const spin = async () => {
    if (busy.current || !user) return
    const amount = parseCredits(betText)
    const problem = validate(amount)
    if (problem) {
      setSpinError({ message: problem })
      return
    }
    const stake = amount as number

    busy.current = true
    hasSpun.current = true
    const restingStops = reels.currentStops()
    setPhase('spinning')
    setResult(null)
    setSpinError(null)
    setMismatch(null)
    setAnnounce('Spinning')
    // Show the stake leaving the balance now; the win is only added once the reels stop.
    setBalance((b) => (typeof b === 'number' ? b - stake : b))
    reels.spin()

    let res: SpinResponse
    try {
      res = await api.spin(stake)
    } catch (err) {
      const failure = err as ApiError
      await reels.land(restingStops)
      busy.current = false
      if (failure.status !== 401) {
        refreshBalance()
        loadInfo() // a refusal may mean the limits or the enabled flag changed
      }
      if (!mounted.current) return
      setPhase('idle')
      setSpinError(failure)
      setAnnounce(`Spin failed: ${failure.message}`)
      return
    }

    const outcome = res.spin
    // The reels land on the server's stops; this asserts they picture the server's grid too.
    if (!sameGrid(gridFromStops(outcome.stops), outcome.grid)) {
      console.error('Spin grid does not match its stops', outcome)
      setMismatch(outcome)
    }

    await reels.land(outcome.stops)
    // The wallet context outlives this page, so the balance is applied even after navigating away.
    if (typeof res.balance === 'number') setBalance(res.balance)
    busy.current = false
    if (!mounted.current) return

    setLanded(outcome.stops)
    setResult(outcome)
    setPhase('result')
    setAnnounce(outcome.payout > 0
      ? `Win: ${formatCredits(outcome.payout)} credits, ${formatMultiplier(outcome.totalMultiplier)} total.`
      : 'No win.')
    loadRecent()
  }

  // Space spins unless the player is typing or a control has focus (which Space would activate).
  const spinRef = useRef(spin)
  useEffect(() => { spinRef.current = spin })
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== 'Space' && e.key !== ' ') return
      if (e.repeat || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return
      if (isTypingTarget(e.target)) return
      e.preventDefault()
      spinRef.current()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  const wins = useMemo(() => (phase === 'result' && result ? result.wins || [] : []), [phase, result])
  const stripWinCells = useMemo(() => {
    const cells = new Set<string>()
    if (!result) return cells
    for (const key of winningCells(wins)) {
      const [reel, row] = key.split(':').map(Number)
      cells.add(`${reel}:${result.stops[reel] + row}`)
    }
    return cells
  }, [wins, result])
  const litLines = useMemo(() => new Set(wins.map((w) => w.line)), [wins])

  const spinning = phase === 'spinning'
  const canSpin = Boolean(user) && !spinning && enabled
  const rtpText = stats ? formatPercent(stats.rtp) : null
  const serverVersion = info?.model?.version

  return (
    <div className='flex flex-col gap-[18px] min-w-0'>
      <div className='grid grid-cols-[minmax(0,1fr)] gap-[18px] items-start min-[1000px]:grid-cols-[minmax(0,1fr)_340px]'>
        <section className={cx('group/machine plate flex flex-col gap-3.5 pt-[18px] px-[18px] pb-5 upto-560:pt-3 upto-560:px-3 upto-560:pb-4', phase === 'result' && wins.length > 0 && 'is-live')} aria-label='Fuse Box slot'>
          <div className='flex justify-between items-center gap-2.5 flex-wrap px-1'>
            <div className='flex flex-col gap-0.5'>
              <h1 className='text-[15px] font-bold tracking-[0.22em] uppercase text-amber'>Main panel</h1>
              <span className='text-muted text-[13px]'>3 reels · 5 circuits · FUSE is wild</span>
            </div>
            <div className='flex items-center gap-2.5'>
              {rtpText && <span className={cx(mono, 'px-2 py-[3px] text-[12px] text-amber-2 bg-[linear-gradient(180deg,#2d3238,#23272c)] border border-edge-2 rounded-sm shadow-[inset_0_1px_0_rgba(255,255,255,0.07)]')} title='Exact return to player over all 27,000 reel combinations'>RTP {rtpText}</span>}
              <span className={cx('inline-flex items-center gap-1.5 text-[11px] font-bold tracking-[0.16em] uppercase text-muted before:w-2 before:h-2 before:rounded-full', enabled ? 'before:bg-win before:shadow-[0_0_8px_var(--color-win)]' : 'before:bg-lose before:shadow-[0_0_8px_var(--color-lose)]')}>{enabled ? 'Live' : 'Off'}</span>
            </div>
          </div>

          <ReelWindow
            reels={REELS}
            attach={reels.attach}
            reelBoxRef={reelBoxRef}
            stops={landed}
            winCells={stripWinCells}
            wins={wins}
            phase={phase}
            reducedMotion={reducedMotion}
          />

          <div className='sr-only' aria-live='polite'>{announce}</div>
          <Readout phase={phase} result={result} reducedMotion={reducedMotion} />
          <WinBreakdown wins={wins} />

          <div className='grid grid-cols-[minmax(0,1fr)_auto] items-center gap-[18px] pt-3.5 pr-[18px] pb-3.5 pl-3.5 rounded-control bg-[rgba(0,0,0,0.22)] border border-rule upto-560:grid-cols-[minmax(0,1fr)] upto-560:p-3'>
            <div className='flex flex-col gap-2 min-w-0'>
              <label className={fieldLabel} htmlFor='stake'>Stake</label>
              <div className='relative max-w-[280px] upto-560:max-w-none'>
                <input
                  id='stake'
                  className={cx(inputBase, mono, 'text-amber-2 text-[22px] font-semibold pr-[46px]')}
                  inputMode='decimal'
                  autoComplete='off'
                  value={betText}
                  onChange={(e) => { setBetText(e.target.value); setSpinError(null) }}
                  onBlur={() => { const v = parseCredits(betText); if (v !== null) setBetText(minorToInput(v)) }}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); spin() } }}
                  disabled={spinning}
                  aria-describedby='stake-limits'
                />
                <span className='absolute right-3 top-1/2 [transform:translateY(-50%)] text-[12px] tracking-[0.1em] text-faint' aria-hidden='true'>CR</span>
              </div>
              <div className='flex gap-1.5 flex-wrap' role='group' aria-label='Adjust stake'>
                <button type='button' className={chip} onClick={() => adjust((x) => Math.floor(x / 2))} disabled={!settings || spinning}>½</button>
                <button type='button' className={chip} onClick={() => adjust((x) => x * 2)} disabled={!settings || spinning}>2×</button>
                <button type='button' className={chip} onClick={() => adjust(() => minBet)} disabled={!settings || spinning}>Min</button>
                <button type='button' className={chip} onClick={() => adjust(() => maxBet)} disabled={!settings || spinning}>Max</button>
              </div>
              <div className='text-muted text-[13px]' id='stake-limits'>
                {settings
                  ? <>Min <span className={mono}>{formatCredits(settings.minBet)}</span> · Max <span className={mono}>{formatCredits(settings.maxBet)}</span></>
                  : 'Limits loading…'}
                {rtpText && <> · <span className={cx(mono, 'text-amber')}>RTP {rtpText}</span></>}
              </div>
            </div>

            <div className='flex flex-col items-center gap-2 p-5'>
              {user
                ? (
                  <button type='button' className={cx(spinBtn, 'text-[22px] tracking-[0.16em]', spinning ? 'disabled:[filter:brightness(0.85)] before:animate-guard-turn motion-reduce:before:animate-none' : 'disabled:[filter:grayscale(0.85)_brightness(0.65)]')} onClick={spin} disabled={!canSpin} aria-keyshortcuts='Space'>
                    <span className='flex flex-col items-center pl-[0.16em]'>{spinning ? '···' : 'Spin'}</span>
                  </button>
                  )
                : (
                  <Link to='/login' className={cx(spinBtn, 'text-[15px] tracking-[0.08em]')} state={{ from: { pathname: '/' } }}>
                    <span className='flex flex-col items-center pl-[0.16em]'>{status === 'loading' ? '···' : <>Log in<small className='text-[10px] tracking-[0.14em] mt-[3px]'>to spin</small></>}</span>
                  </Link>
                  )}
              <span className='mt-2.5 text-[13px] text-muted'>{user ? 'or press Space' : 'Play money only'}</span>
            </div>
          </div>

          <ErrorNote error={spinError} />
          {settings && !enabled && <Notice tone='warn'>The operator has switched the game off. Spins are paused until it is back on.</Notice>}
          <ErrorNote error={infoError} onRetry={loadInfo} />
          {serverVersion && serverVersion !== MODEL.version && (
            <Notice tone='warn'>The server runs model <code>{serverVersion}</code> but this page was built for <code>{MODEL.version}</code>; reel pictures may not match.</Notice>
          )}
          {mismatch && (
            <Notice tone='warn'>Display check failed: the server's grid for spin #{mismatch.id} does not match its stops. The reels show the stops; please report this.</Notice>
          )}
        </section>

        <aside className='flex flex-col gap-[18px] min-w-0'>
          <section className={sidePanel}>
            <div className={panelHead}>
              <h2 className={panelTitle}>Last spins</h2>
              {user && <Link to='/history' className={cx(link, 'text-[13px]')}>History →</Link>}
            </div>
            <RecentSpins spins={recent} loading={recentLoading} error={recentError} onRetry={loadRecent} signedIn={Boolean(user)} />
          </section>

          <section className={sidePanel}>
            <h2 className={panelTitleAlone}>Circuits (paylines)</h2>
            <PaylinesLegend lit={litLines} />
          </section>

          <section className={sidePanel}>
            <div className={panelHead}>
              <h2 className={panelTitle}>Paytable</h2>
              <Link to='/fairness' className={cx(link, 'text-[13px]')}>How it's fair →</Link>
            </div>
            <Paytable model={info?.model || MODEL} />
          </section>
        </aside>
      </div>
    </div>
  )
}
