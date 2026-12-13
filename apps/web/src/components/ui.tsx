import type { ReactNode } from 'react'
import type { ErrorDetail } from '../api/types.ts'
import { btn, cx, mono, statLabel } from '../ui/styles.ts'

/** Anything shown as an error: an ApiError, a thrown Error, or a plain { message }. */
export interface UiError {
  message?: string
  details?: unknown
}

type Tone = 'info' | 'success' | 'warn' | 'error'

export const NOTE_TONE: Record<Tone, string> = {
  error: 'bg-[rgba(255,90,95,0.08)] border-[rgba(255,90,95,0.45)] text-[#ffc4c6]',
  info: 'bg-[rgba(55,232,255,0.06)] border-[rgba(55,232,255,0.35)] text-[#c9f8ff]',
  success: 'bg-[rgba(70,224,138,0.08)] border-[rgba(70,224,138,0.4)] text-[#c8f7da]',
  warn: 'bg-[rgba(255,179,0,0.08)] border-[rgba(255,179,0,0.45)] text-[#ffe3a6]'
}

export const note = (tone: Tone): string => cx('px-3 py-2.5 rounded-control border text-[14px]', NOTE_TONE[tone])
export const noteDetails = 'mt-1.5 mx-0 mb-0 pl-[18px] text-[13px]'

export const checksRow = 'flex flex-wrap gap-2'
export const checkBase = 'inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[13px] border'
export const checkNa = cx(checkBase, 'text-muted border-edge-2')

export function ErrorNote ({ error, onRetry }: { error: UiError | null | undefined, onRetry?: () => void }) {
  if (!error) return null
  const details: ErrorDetail[] = Array.isArray(error.details) ? error.details : []
  return (
    <div className={note('error')} role='alert'>
      <div className='flex justify-between items-center gap-2.5'>
        <span>{error.message || 'Something went wrong.'}</span>
        {onRetry && <button type='button' className={btn('ghost', 'sm')} onClick={onRetry}>Retry</button>}
      </div>
      {details.length > 0 && (
        <ul className={noteDetails}>
          {details.map((d, i) => (
            <li key={i}>
              {d.path ? <code>{d.location ? `${d.location}${d.path}` : d.path}</code> : null} {d.message}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

export function Notice ({ children, tone = 'info' }: { children?: ReactNode, tone?: Tone }) {
  if (!children) return null
  return <div className={note(tone)} role='status'>{children}</div>
}

export function Check ({ ok, children }: { ok: boolean, children?: ReactNode }) {
  return (
    <span className={cx(checkBase, ok ? 'text-win border-[rgba(70,224,138,0.45)] bg-[rgba(70,224,138,0.08)]' : 'text-lose border-[rgba(255,90,95,0.45)] bg-[rgba(255,90,95,0.08)]')}>
      <span className='font-bold' aria-hidden='true'>{ok ? '✓' : '✗'}</span>
      <span>{children}</span>
      <span className='sr-only'>{ok ? 'passed' : 'failed'}</span>
    </span>
  )
}

export function Hash ({ value, label }: { value?: string | null, label?: string }) {
  return (
    <div className='flex flex-col gap-1 min-w-0'>
      {label && <div className='text-[11px] font-bold tracking-[0.12em] uppercase text-muted'>{label}</div>}
      <code className='block px-2.5 py-2 rounded-control bg-well border border-rule text-[12px] break-all wrap-anywhere'>{value || '—'}</code>
    </div>
  )
}

export function Loading ({ children = 'Loading…' }: { children?: ReactNode }) {
  return <div className='flex items-center gap-2.5 text-muted py-4'><span className='w-4 h-4 rounded-full border-2 border-edge-2 border-t-amber animate-spinner' aria-hidden='true' />{children}</div>
}

const STAT_TONE = { amber: 'text-amber-2', win: 'text-win', lose: 'text-lose' }

export function Stat ({ label, value, sub, tone }: { label: ReactNode, value: ReactNode, sub?: ReactNode, tone?: 'amber' | 'win' | 'lose' }) {
  return (
    <div className='flex flex-col gap-0.5 min-w-0'>
      <div className={statLabel}>{label}</div>
      <div className={cx('text-[22px] font-semibold wrap-anywhere', mono, tone && STAT_TONE[tone])}>{value}</div>
      {sub && <div className='text-[12px] text-faint'>{sub}</div>}
    </div>
  )
}

export function LoadMore ({ nextBeforeId, loading, onClick }: { nextBeforeId: number | null | undefined, loading: boolean, onClick: () => void }) {
  if (nextBeforeId === null || nextBeforeId === undefined) return null
  return (
    <div className='flex justify-center pt-3'>
      <button type='button' className={btn('ghost')} onClick={onClick} disabled={loading}>
        {loading ? 'Loading…' : 'Load more'}
      </button>
    </div>
  )
}
