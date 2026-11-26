import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router'
import { MODEL, REELS, gridFromStops } from '@fuse-box/slot-math'
import { api } from '../api/client.js'
import { useAuth } from '../context/AuthContext.jsx'
import ReelWindow from '../components/ReelWindow.jsx'
import MiniGrid from '../components/MiniGrid.jsx'
import Paytable from '../components/Paytable.jsx'
import PaylinesLegend from '../components/PaylinesLegend.jsx'
import { SymbolIcon, symbolName } from '../components/Symbols.jsx'
import { ErrorNote, Notice } from '../components/ui.jsx'
import { useReels } from '../hooks/useReels.js'
import { useReducedMotion } from '../hooks/useReducedMotion.js'
import { useCountUp } from '../hooks/useCountUp.js'
import { formatCredits, formatMultiplier, formatPercent, formatTime, minorToInput, parseCredits } from '../lib/format.js'
import { lineById, lineColor, winningCells } from '../lib/lines.js'

const REEL_LENGTH = REELS[0].length
// Resting picture before the first spin: shows the wild without lining up a win.
const IDLE_STOPS = [15, 0, 0]
const BET_KEY = 'fusebox.bet'
const DEFAULT_BET = 100

const readStoredBet = () => {
  try {
    return window.localStorage.getItem(BET_KEY) || ''
  } catch {
    return ''
  }
}

const storeBet = (text) => {
  try {
    window.localStorage.setItem(BET_KEY, text)
  } catch {
    // Remembering the stake is a convenience only.
  }
}

const sameGrid = (a, b) => JSON.stringify(a) === JSON.stringify(b)

const isTypingTarget = (el) => Boolean(el && el.closest && el.closest('input, textarea, select, button, a, [contenteditable]:not([contenteditable="false"]), [role="button"]'))

function Readout ({ phase, result, reducedMotion }) {
  const payout = phase === 'result' && result ? Number(result.payout) || 0 : 0
  const mult = result ? Number(result.totalMultiplier) || 0 : 0
  const duration = mult >= 20 ? 1900 : mult >= 5 ? 1250 : 800
  const shown = useCountUp(payout, { duration, instant: reducedMotion, key: result?.id })

  if (phase === 'spinning') {
    return (
      <div className='readout is-busy'>
        <span className='readout-label'>Routing current</span>
        <span className='readout-dots' aria-hidden='true'><i /><i /><i /></span>
      </div>
    )
  }
  if (phase !== 'result' || !result) {
    return (
      <div className='readout'>
        <span className='readout-label'>Ready</span>
        <span className='readout-hint'>Set a stake and close the circuit</span>
      </div>
    )
  }
  if (payout > 0) {
    return (
      <div className={`readout is-win${mult >= 20 ? ' is-big' : ''}`}>
        <span className='readout-label'>Circuit closed</span>
        <span className='readout-amount mono'>+{formatCredits(shown)}</span>
        <span className='readout-mult mono'>{formatMultiplier(mult)}<small> total</small></span>
      </div>
    )
  }
  return (
    <div className='readout is-dead'>
      <span className='readout-label'>No circuit</span>
      <span className='readout-hint'>Stake {formatCredits(result.amount)} — try again</span>
    </div>
  )
}

function WinBreakdown ({ wins }) {
  if (!wins.length) return null
  return (
    <ul className='breakdown' aria-label='Winning lines'>
      {wins.map((w) => {
        const line = lineById(w.line)
        return (
          <li key={w.line} className='breakdown-row' style={{ '--line': lineColor(w.line) }}>
            <span className='breakdown-line'><span className='swatch' aria-hidden='true' />Line {w.line}{line ? ` · ${line.name}` : ''}</span>
            <span className='breakdown-symbol'>
              <SymbolIcon id={w.symbol} />
              <span>{symbolName(w.symbol)}{w.wilds > 0 && w.symbol !== MODEL.wild ? <small className='muted'> +{w.wilds} wild</small> : null}</span>
            </span>
            <span className='breakdown-mult mono'>{formatMultiplier(w.multiplier)}</span>
            <span className='breakdown-pay mono text-win'>+{formatCredits(w.payout)}</span>
          </li>
        )
      })}
    </ul>
  )
}

function RecentSpins ({ spins, loading, error, onRetry, signedIn }) {
  if (!signedIn) return <p className='muted small'>Log in to see your spins here.</p>
  if (error) return <ErrorNote error={error} onRetry={onRetry} />
  if (loading && !spins.length) return <p className='muted small'>Loading…</p>
  if (!spins.length) return <p className='muted small'>No spins yet. Your last ten will show up here.</p>
  return (
    <ul className='recent'>
      {spins.map((s) => (
        <li key={s.id} className={`recent-row${s.payout > 0 ? ' is-win' : ''}`}>
          <MiniGrid grid={s.grid} win={winningCells(s.wins)} size='xs' />
          <span className='recent-meta'>
            <span className='muted small'>{formatTime(s.createdAt)}</span>
            <span className='mono small'>stake {formatCredits(s.amount)}</span>
          </span>
          <span className='recent-result'>
            <span className='mono recent-mult'>{s.totalMultiplier > 0 ? formatMultiplier(s.totalMultiplier) : '—'}</span>
            <span className={`mono small ${s.payout > 0 ? 'text-win' : 'muted'}`}>{s.payout > 0 ? `+${formatCredits(s.payout)}` : '0.00'}</span>
          </span>
        </li>
      ))}
    </ul>
  )
}

export default function PlayPage () {
  const { user, status, balance, setBalance, refreshBalance } = useAuth()
  const reducedMotion = useReducedMotion()

  const [info, setInfo] = useState(null) // GET /slots/model
  const [infoError, setInfoError] = useState(null)
  const [betText, setBetText] = useState(readStoredBet)
  const [phase, setPhase] = useState('idle') // idle | spinning | result
  const [result, setResult] = useState(null)
  const [landed, setLanded] = useState(IDLE_STOPS)
  const [spinError, setSpinError] = useState(null)
  const [mismatch, setMismatch] = useState(null)
  const [announce, setAnnounce] = useState('')
  const [recent, setRecent] = useState([])
  const [recentLoading, setRecentLoading] = useState(false)
  const [recentError, setRecentError] = useState(null)

  const mounted = useRef(true)
  const busy = useRef(false)
  const hasSpun = useRef(false)
  useEffect(() => {
    mounted.current = true
    return () => { mounted.current = false }
  }, [])

  const reelBoxes = useRef([])
  const reelBoxRef = useCallback((i) => (el) => { reelBoxes.current[i] = el }, [])
  const onReelStop = useCallback((i) => {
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
      if (mounted.current) setInfoError(err)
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
      if (mounted.current) setRecentError(err)
    } finally {
      if (mounted.current) setRecentLoading(false)
    }
  }, [reels])

  useEffect(() => {
    if (user) loadRecent()
    else setRecent([])
  }, [user, loadRecent])

  const minBet = settings?.minBet
  const maxBet = settings?.maxBet
  const clamp = (x) => Math.min(maxBet, Math.max(minBet, x))
  const adjust = (fn) => {
    if (!settings) return
    const current = parseCredits(betText) ?? minBet
    setBetText(minorToInput(clamp(fn(current))))
    setSpinError(null)
  }

  const validate = (amount) => {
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

    busy.current = true
    hasSpun.current = true
    const restingStops = reels.currentStops()
    setPhase('spinning')
    setResult(null)
    setSpinError(null)
    setMismatch(null)
    setAnnounce('Spinning')
    // Show the stake leaving the balance now; the win is only added once the reels stop.
    setBalance((b) => (typeof b === 'number' ? b - amount : b))
    reels.spin()

    let res
    try {
      res = await api.spin(amount)
    } catch (err) {
      await reels.land(restingStops)
      busy.current = false
      if (err.status !== 401) {
        refreshBalance()
        loadInfo() // a refusal may mean the limits or the enabled flag changed
      }
      if (!mounted.current) return
      setPhase('idle')
      setSpinError(err)
      setAnnounce(`Spin failed: ${err.message}`)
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
    const onKey = (e) => {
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
    const cells = new Set()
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
    <div className='page play-page'>
      <div className='play-grid'>
        <section className={`machine plate${phase === 'result' && wins.length ? ' is-live' : ''}`} aria-label='Fuse Box slot'>
          <div className='machine-head'>
            <div className='machine-title'>
              <h1 className='stencil'>Main panel</h1>
              <span className='muted small'>3 reels · 5 circuits · FUSE is wild</span>
            </div>
            <div className='machine-tags'>
              {rtpText && <span className='tag-plate mono' title='Exact return to player over all 27,000 reel combinations'>RTP {rtpText}</span>}
              <span className={`status-led ${enabled ? 'is-on' : 'is-off'}`}>{enabled ? 'Live' : 'Off'}</span>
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

          <div className='controls'>
            <div className='stake'>
              <label className='field-label' htmlFor='stake'>Stake</label>
              <div className='stake-input'>
                <input
                  id='stake'
                  className='input mono'
                  inputMode='decimal'
                  autoComplete='off'
                  value={betText}
                  onChange={(e) => { setBetText(e.target.value); setSpinError(null) }}
                  onBlur={() => { const v = parseCredits(betText); if (v !== null) setBetText(minorToInput(v)) }}
                  onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); spin() } }}
                  disabled={spinning}
                  aria-describedby='stake-limits'
                />
                <span className='stake-unit' aria-hidden='true'>CR</span>
              </div>
              <div className='stake-quick' role='group' aria-label='Adjust stake'>
                <button type='button' className='chip' onClick={() => adjust((x) => Math.floor(x / 2))} disabled={!settings || spinning}>½</button>
                <button type='button' className='chip' onClick={() => adjust((x) => x * 2)} disabled={!settings || spinning}>2×</button>
                <button type='button' className='chip' onClick={() => adjust(() => minBet)} disabled={!settings || spinning}>Min</button>
                <button type='button' className='chip' onClick={() => adjust(() => maxBet)} disabled={!settings || spinning}>Max</button>
              </div>
              <div className='stake-meta small' id='stake-limits'>
                {settings
                  ? <>Min <span className='mono'>{formatCredits(settings.minBet)}</span> · Max <span className='mono'>{formatCredits(settings.maxBet)}</span></>
                  : 'Limits loading…'}
                {rtpText && <> · <span className='mono text-amber'>RTP {rtpText}</span></>}
              </div>
            </div>

            <div className='spin-wrap'>
              {user
                ? (
                  <button type='button' className={`spin-btn${spinning ? ' is-spinning' : ''}`} onClick={spin} disabled={!canSpin} aria-keyshortcuts='Space'>
                    <span>{spinning ? '···' : 'Spin'}</span>
                  </button>
                  )
                : (
                  <Link to='/login' className='spin-btn is-login' state={{ from: { pathname: '/' } }}>
                    <span>{status === 'loading' ? '···' : <>Log in<small>to spin</small></>}</span>
                  </Link>
                  )}
              <span className='spin-hint small muted'>{user ? 'or press Space' : 'Play money only'}</span>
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

        <aside className='play-side'>
          <section className='plate side-panel'>
            <div className='panel-head'>
              <h2 className='panel-title'>Last spins</h2>
              {user && <Link to='/history' className='link small'>History →</Link>}
            </div>
            <RecentSpins spins={recent} loading={recentLoading} error={recentError} onRetry={loadRecent} signedIn={Boolean(user)} />
          </section>

          <section className='plate side-panel'>
            <h2 className='panel-title'>Circuits (paylines)</h2>
            <PaylinesLegend lit={litLines} />
          </section>

          <section className='plate side-panel'>
            <div className='panel-head'>
              <h2 className='panel-title'>Paytable</h2>
              <Link to='/fairness' className='link small'>How it's fair →</Link>
            </div>
            <Paytable model={info?.model || MODEL} />
          </section>
        </aside>
      </div>
    </div>
  )
}
