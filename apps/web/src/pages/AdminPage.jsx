import { useCallback, useEffect, useState } from 'react'
import { api } from '../api/client.js'
import { ErrorNote, Loading, Notice, Stat } from '../components/ui.jsx'
import { formatCredits, formatInt, formatMultiplier, formatPercent, formatSignedCredits, minorToInput, parseCredits } from '../lib/format.js'

const toForm = (s) => ({ enabled: Boolean(s.enabled), minBet: minorToInput(s.minBet), maxBet: minorToInput(s.maxBet) })

/** Only changed fields go into the PATCH, but limits are validated against the merged result. */
function buildPatch (settings, form) {
  const minBet = parseCredits(form.minBet)
  if (minBet === null || minBet <= 0) throw new Error('Min bet must be a positive amount in credits, e.g. 0.10.')
  const maxBet = parseCredits(form.maxBet)
  if (maxBet === null || maxBet <= 0) throw new Error('Max bet must be a positive amount in credits, e.g. 100.00.')
  if (minBet > maxBet) throw new Error('Min bet cannot be larger than max bet.')

  const patch = {}
  if (form.enabled !== Boolean(settings.enabled)) patch.enabled = form.enabled
  if (minBet !== Number(settings.minBet)) patch.minBet = minBet
  if (maxBet !== Number(settings.maxBet)) patch.maxBet = maxBet
  return patch
}

function SettingsForm ({ settings, onSaved }) {
  const [form, setForm] = useState(() => toForm(settings))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [message, setMessage] = useState(null)

  useEffect(() => { setForm(toForm(settings)) }, [settings])

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const submit = async (e) => {
    e.preventDefault()
    setError(null)
    setMessage(null)
    let patch
    try {
      patch = buildPatch(settings, form)
    } catch (err) {
      setError(err)
      return
    }
    if (!Object.keys(patch).length) {
      setMessage('Nothing changed.')
      return
    }
    setBusy(true)
    try {
      const res = await api.updateAdminSettings(patch)
      onSaved(res.settings)
      setMessage(`Saved: ${Object.keys(patch).join(', ')}.`)
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className='plate settings-form' onSubmit={submit}>
      <div className='panel-head'>
        <h2 className='panel-title'>Game settings</h2>
        <label className='breaker'>
          <input type='checkbox' checked={form.enabled} onChange={set('enabled')} />
          <span className='breaker-track' aria-hidden='true'><span className='breaker-knob' /></span>
          <span className={`small ${form.enabled ? 'text-win' : 'text-lose'}`}>{form.enabled ? 'Enabled' : 'Disabled'}</span>
        </label>
      </div>
      <div className='form-grid'>
        <label className='field'>
          <span className='field-label'>Min bet (credits)</span>
          <input className='input mono' inputMode='decimal' value={form.minBet} onChange={set('minBet')} />
        </label>
        <label className='field'>
          <span className='field-label'>Max bet (credits)</span>
          <input className='input mono' inputMode='decimal' value={form.maxBet} onChange={set('maxBet')} />
        </label>
      </div>
      <div className='form-actions'>
        <button type='submit' className='btn btn-primary' disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
        <button type='button' className='btn btn-ghost' onClick={() => { setForm(toForm(settings)); setError(null); setMessage(null) }} disabled={busy}>Reset</button>
      </div>
      <ErrorNote error={error} />
      <Notice tone='success'>{message}</Notice>
    </form>
  )
}

const pct = (x) => (x === null || x === undefined ? '—' : formatPercent(x))

function StatsPanel ({ stats, theory }) {
  const wagered = Number(stats.wagered) || 0
  const paidOut = Number(stats.paidOut) || 0
  const net = wagered - paidOut
  const big = stats.biggestWin
  return (
    <div className='stat-grid'>
      <div className='plate stat-card'><Stat label='Spins' value={formatInt(stats.spins)} /></div>
      <div className='plate stat-card'><Stat label='Players' value={formatInt(stats.players)} /></div>
      <div className='plate stat-card'><Stat label='Wagered' value={formatCredits(stats.wagered)} sub='credits' /></div>
      <div className='plate stat-card'><Stat label='Paid out' value={formatCredits(stats.paidOut)} sub='credits' /></div>
      <div className='plate stat-card'>
        <Stat label='House net' value={formatSignedCredits(net)} tone={net >= 0 ? 'win' : 'lose'} sub='wagered − paid out' />
      </div>
      <div className='plate stat-card'>
        <Stat label='Actual RTP' value={pct(stats.actualRtp)} sub={<>theoretical <span className='mono'>{formatPercent(stats.theoreticalRtp, 4)}</span></>} tone='amber' />
      </div>
      <div className='plate stat-card'>
        <Stat label='Hit rate' value={pct(stats.hitRate)} sub={theory ? <>theoretical <span className='mono'>{formatPercent(theory.hitFrequency)}</span></> : null} />
      </div>
      <div className='plate stat-card'>
        <Stat
          label='Biggest win'
          value={big ? formatMultiplier(big.multiplier) : '—'}
          sub={big ? <>{big.username} · <span className='mono'>{formatCredits(big.payout)}</span></> : 'no wins yet'}
          tone={big ? 'win' : undefined}
        />
      </div>
    </div>
  )
}

export default function AdminPage () {
  const [settings, setSettings] = useState(null)
  const [settingsError, setSettingsError] = useState(null)
  const [stats, setStats] = useState(null)
  const [theory, setTheory] = useState(null)
  const [statsError, setStatsError] = useState(null)
  const [statsLoading, setStatsLoading] = useState(false)

  const loadSettings = useCallback(async () => {
    setSettingsError(null)
    try {
      const res = await api.adminSettings()
      setSettings(res.settings)
    } catch (err) {
      setSettingsError(err)
    }
  }, [])

  const loadStats = useCallback(async () => {
    setStatsLoading(true)
    setStatsError(null)
    try {
      setStats(await api.adminStats())
    } catch (err) {
      setStatsError(err)
    } finally {
      setStatsLoading(false)
    }
  }, [])

  useEffect(() => {
    loadSettings()
    loadStats()
    // Theoretical hit frequency comes from the public par sheet; it's context, not critical.
    api.slotModel().then((res) => setTheory(res.stats)).catch(() => {})
  }, [loadSettings, loadStats])

  return (
    <div className='page admin-page'>
      <div className='page-head'>
        <div>
          <h1 className='page-title'>Admin</h1>
          <p className='muted'>Breaker panel: game limits and house performance.</p>
        </div>
        <button type='button' className='btn btn-ghost btn-sm' onClick={loadStats} disabled={statsLoading}>
          {statsLoading ? 'Refreshing…' : 'Refresh stats'}
        </button>
      </div>

      <section className='stack'>
        <h2 className='section-title'>Stats</h2>
        <ErrorNote error={statsError} onRetry={loadStats} />
        {stats ? <StatsPanel stats={stats} theory={theory} /> : !statsError && <Loading />}
      </section>

      <section className='stack'>
        <h2 className='section-title'>Settings</h2>
        <ErrorNote error={settingsError} onRetry={loadSettings} />
        {settings ? <SettingsForm settings={settings} onSaved={(s) => s && setSettings(s)} /> : !settingsError && <Loading />}
      </section>
    </div>
  )
}
