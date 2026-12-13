import { useState } from 'react'
import type { FormEvent } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router'
import type { Location } from 'react-router'
import { useAuth } from '../context/AuthContext.tsx'
import { ErrorNote, Notice } from '../components/ui.tsx'
import type { UiError } from '../components/ui.tsx'
import { BrandMark } from '../components/Brand.tsx'
import { wordmark, wordmarkBox } from '../components/Layout.tsx'
import { btn, chipBase, cx, field, fieldLabel, form, input, mono, page } from '../ui/styles.ts'

const DEMO_LOGINS = [
  { username: 'alice', password: 'password123' },
  { username: 'admin', password: 'admin12345' }
]

type Mode = 'login' | 'register'

const tab = (active: boolean) => cx('p-2 border-0 rounded-sm bg-transparent font-semibold cursor-pointer', active ? 'bg-[linear-gradient(180deg,#2c3238,#22272c)] text-fg shadow-[inset_0_-2px_0_var(--color-amber)]' : 'text-muted')

export default function LoginPage () {
  const { user, login, register } = useAuth()
  const navigate = useNavigate()
  const location = useLocation() as Location<{ from?: { pathname?: string, search?: string }, expired?: boolean } | null>
  const [mode, setMode] = useState<Mode>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<UiError | null>(null)

  const fromPath = location.state?.from?.pathname
  const from = fromPath && fromPath !== '/login' ? `${fromPath}${location.state?.from?.search || ''}` : '/'

  if (user) return <Navigate to={from} replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      const name = username.trim()
      if (mode === 'login') await login(name, password)
      else await register(name, password)
      navigate(from, { replace: true })
    } catch (err) {
      setError(err as UiError)
    } finally {
      setBusy(false)
    }
  }

  const switchMode = (next: Mode) => {
    setMode(next)
    setError(null)
  }

  return (
    <div className={cx(page, 'items-center pt-3')}>
      <section className='plate w-full max-w-[420px] flex flex-col gap-4 p-6'>
        <div className='flex items-center gap-3 [&>svg]:w-11 [&>svg]:h-11'>
          <BrandMark />
          <div>
            <div className={cx(wordmark, 'mb-1.5')}>FUSE<span className={wordmarkBox}>BOX</span></div>
            <div className='text-muted text-[13px]'>Provably-fair 3-reel slot · play money</div>
          </div>
        </div>

        <div className='grid grid-cols-[1fr_1fr] p-[3px] gap-[3px] bg-well border border-edge rounded-control' role='tablist' aria-label='Account'>
          <button type='button' role='tab' aria-selected={mode === 'login'} className={tab(mode === 'login')} onClick={() => switchMode('login')}>Log in</button>
          <button type='button' role='tab' aria-selected={mode === 'register'} className={tab(mode === 'register')} onClick={() => switchMode('register')}>Create account</button>
        </div>

        <h1 className='text-[22px] font-bold'>{mode === 'login' ? 'Clock in' : 'Get 1,000.00 play credits'}</h1>
        {location.state?.expired && <Notice tone='info'>Your session ended. Log in again to keep playing.</Notice>}

        <form className={form} onSubmit={submit}>
          <label className={field}>
            <span className={fieldLabel}>Username</span>
            <input className={input} autoComplete='username' autoCapitalize='none' spellCheck={false} value={username} onChange={(e) => setUsername(e.target.value)} required />
          </label>
          <label className={field}>
            <span className={fieldLabel}>Password</span>
            <input
              className={input}
              type='password'
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </label>
          <button type='submit' className={btn('primary', 'lg', 'w-full')} disabled={busy}>
            {busy ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
          </button>
        </form>
        <ErrorNote error={error} />

        <div className='flex flex-wrap items-center gap-2'>
          <span className='text-muted text-[13px]'>Demo logins:</span>
          {DEMO_LOGINS.map((d) => (
            <button
              key={d.username}
              type='button'
              className={cx(chipBase, mono, 'font-medium text-[12px]')}
              onClick={() => { setMode('login'); setUsername(d.username); setPassword(d.password); setError(null) }}
            >
              {d.username} / {d.password}
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}
