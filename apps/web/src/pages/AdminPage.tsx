import { useCallback, useEffect, useState } from 'react'
import type { ChangeEvent, FormEvent } from 'react'
import { api } from '../api/client.ts'
import type { AdminStats, ModelStats, Settings } from '../api/types.ts'
import { ErrorNote, Loading, Notice, Stat } from '../components/ui.tsx'
import type { UiError } from '../components/ui.tsx'
import { formatCredits, formatInt, formatMultiplier, formatPercent, formatSignedCredits, minorToInput, parseCredits } from '../lib/format.ts'
import { btn, cx, field, fieldLabel, formActions, input, mono, page, pageHead, pageTitle, panelHead, panelTitle, plate, sectionTitle, stack } from '../ui/styles.ts'

const statCard = 'plate p-4 upto-640:p-3.5'

interface SettingsFormState {
  enabled: boolean
  minBet: string
  maxBet: string
}

const toForm = (s: Settings): SettingsFormState => ({ enabled: Boolean(s.enabled), minBet: minorToInput(s.minBet), maxBet: minorToInput(s.maxBet) })

/** Only changed fields go into the PATCH, but limits are validated against the merged result. */
function buildPatch (settings: Settings, form: SettingsFormState): Partial<Settings> {
  const minBet = parseCredits(form.minBet)
  if (minBet === null || minBet <= 0) throw new Error('Min bet must be a positive amount in credits, e.g. 0.10.')
  const maxBet = parseCredits(form.maxBet)
  if (maxBet === null || maxBet <= 0) throw new Error('Max bet must be a positive amount in credits, e.g. 100.00.')
  if (minBet > maxBet) throw new Error('Min bet cannot be larger than max bet.')

  const patch: Partial<Settings> = {}
  if (form.enabled !== Boolean(settings.enabled)) patch.enabled = form.enabled
  if (minBet !== Number(settings.minBet)) patch.minBet = minBet
  if (maxBet !== Number(settings.maxBet)) patch.maxBet = maxBet
  return patch
}

function SettingsForm ({ settings, onSaved }: { settings: Settings, onSaved: (s: Settings) => void }) {
  const [form, setForm] = useState(() => toForm(settings))
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<UiError | null>(null)
  const [message, setMessage] = useState<string | null>(null)

  useEffect(() => { setForm(toForm(settings)) }, [settings])

  const set = (key: keyof SettingsFormState) => (e: ChangeEvent<HTMLInputElement>) => setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }))

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setError(null)
    setMessage(null)
    let patch: Partial<Settings>
    try {
      patch = buildPatch(settings, form)
    } catch (err) {
      setError(err as UiError)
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
      setError(err as UiError)
    } finally {
      setBusy(false)
    }
  }

  return (
    <form className={cx(plate, 'max-w-[640px]')} onSubmit={submit}>
      <div className={panelHead}>
        <h2 className={panelTitle}>Game settings</h2>
        <label className='inline-flex items-center gap-2.5 cursor-pointer'>
          <input className='peer absolute opacity-0 w-px h-px' type='checkbox' checked={form.enabled} onChange={set('enabled')} />
          <span className='relative w-12 h-[26px] rounded-[5px] bg-[#3a1416] border border-black shadow-[inset_0_2px_5px_rgba(0,0,0,0.6)] [transition:background_0.2s] peer-checked:bg-[#10361f] peer-checked:[&>span]:[transform:translateX(22px)] peer-focus-visible:outline-2 peer-focus-visible:outline-amber peer-focus-visible:outline-offset-2' aria-hidden='true'><span className='absolute top-0.5 left-0.5 w-5 h-5 rounded-[3px] bg-[linear-gradient(180deg,#cfd5db,#868f98)] shadow-[0_2px_3px_rgba(0,0,0,0.5)] [transition:transform_0.18s]' /></span>
          <span className={`text-[13px] ${form.enabled ? 'text-win' : 'text-lose'}`}>{form.enabled ? 'Enabled' : 'Disabled'}</span>
        </label>
      </div>
      <div className='grid grid-cols-[repeat(auto-fit,minmax(180px,1fr))] gap-3.5 mb-3.5'>
        <label className={field}>
          <span className={fieldLabel}>Min bet (credits)</span>
          <input className={cx(input, mono)} inputMode='decimal' value={form.minBet} onChange={set('minBet')} />
        </label>
        <label className={field}>
          <span className={fieldLabel}>Max bet (credits)</span>
          <input className={cx(input, mono)} inputMode='decimal' value={form.maxBet} onChange={set('maxBet')} />
        </label>
      </div>
      <div className={formActions}>
        <button type='submit' className={btn('primary')} disabled={busy}>{busy ? 'Saving…' : 'Save changes'}</button>
        <button type='button' className={btn('ghost')} onClick={() => { setForm(toForm(settings)); setError(null); setMessage(null) }} disabled={busy}>Reset</button>
      </div>
      <ErrorNote error={error} />
      <Notice tone='success'>{message}</Notice>
    </form>
  )
}

const pct = (x: number | null | undefined) => (x === null || x === undefined ? '—' : formatPercent(x))

function StatsPanel ({ stats, theory }: { stats: AdminStats, theory: ModelStats | null }) {
  const wagered = Number(stats.wagered) || 0
  const paidOut = Number(stats.paidOut) || 0
  const net = wagered - paidOut
  const big = stats.biggestWin
  return (
    <div className='grid grid-cols-[repeat(auto-fill,minmax(min(170px,100%),1fr))] gap-3'>
      <div className={statCard}><Stat label='Spins' value={formatInt(stats.spins)} /></div>
      <div className={statCard}><Stat label='Players' value={formatInt(stats.players)} /></div>
      <div className={statCard}><Stat label='Wagered' value={formatCredits(stats.wagered)} sub='credits' /></div>
      <div className={statCard}><Stat label='Paid out' value={formatCredits(stats.paidOut)} sub='credits' /></div>
      <div className={statCard}>
        <Stat label='House net' value={formatSignedCredits(net)} tone={net >= 0 ? 'win' : 'lose'} sub='wagered − paid out' />
      </div>
      <div className={statCard}>
        <Stat label='Actual RTP' value={pct(stats.actualRtp)} sub={<>theoretical <span className={mono}>{formatPercent(stats.theoreticalRtp, 4)}</span></>} tone='amber' />
      </div>
      <div className={statCard}>
        <Stat label='Hit rate' value={pct(stats.hitRate)} sub={theory ? <>theoretical <span className={mono}>{formatPercent(theory.hitFrequency)}</span></> : null} />
      </div>
      <div className={statCard}>
        <Stat
          label='Biggest win'
          value={big ? formatMultiplier(big.multiplier) : '—'}
          sub={big ? <>{big.username} · <span className={mono}>{formatCredits(big.payout)}</span></> : 'no wins yet'}
          tone={big ? 'win' : undefined}
        />
      </div>
    </div>
  )
}

export default function AdminPage () {
  const [settings, setSettings] = useState<Settings | null>(null)
  const [settingsError, setSettingsError] = useState<UiError | null>(null)
  const [stats, setStats] = useState<AdminStats | null>(null)
  const [theory, setTheory] = useState<ModelStats | null>(null)
  const [statsError, setStatsError] = useState<UiError | null>(null)
  const [statsLoading, setStatsLoading] = useState(false)

  const loadSettings = useCallback(async () => {
    setSettingsError(null)
    try {
      const res = await api.adminSettings()
      setSettings(res.settings)
    } catch (err) {
      setSettingsError(err as UiError)
    }
  }, [])

  const loadStats = useCallback(async () => {
    setStatsLoading(true)
    setStatsError(null)
    try {
      setStats(await api.adminStats())
    } catch (err) {
      setStatsError(err as UiError)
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
    <div className={page}>
      <div className={pageHead}>
        <div>
          <h1 className={pageTitle}>Admin</h1>
          <p className='text-muted'>Breaker panel: game limits and house performance.</p>
        </div>
        <button type='button' className={btn('ghost', 'sm')} onClick={loadStats} disabled={statsLoading}>
          {statsLoading ? 'Refreshing…' : 'Refresh stats'}
        </button>
      </div>

      <section className={stack}>
        <h2 className={sectionTitle}>Stats</h2>
        <ErrorNote error={statsError} onRetry={loadStats} />
        {stats ? <StatsPanel stats={stats} theory={theory} /> : !statsError && <Loading />}
      </section>

      <section className={stack}>
        <h2 className={sectionTitle}>Settings</h2>
        <ErrorNote error={settingsError} onRetry={loadSettings} />
        {settings ? <SettingsForm settings={settings} onSaved={(s) => s && setSettings(s)} /> : !settingsError && <Loading />}
      </section>
    </div>
  )
}
