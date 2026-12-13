import type { AdminStats, AuthResult, ErrorDetail, FaucetResult, LedgerPage, Me, ModelInfo, RotateResult, SeedState, Settings, SpinPage, SpinResponse } from './types.ts'

const BASE = '/api/v1'
const TOKEN_KEY = 'fusebox.token'

interface ApiErrorInit {
  status?: number
  code?: string
  message?: string
  details?: unknown
}

export class ApiError extends Error {
  status: number
  code: string
  details: ErrorDetail[]

  constructor ({ status = 0, code = 'NETWORK_ERROR', message = 'Request failed', details = [] }: ApiErrorInit = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = Array.isArray(details) ? details : []
  }
}

const readStoredToken = (): string | null => {
  try {
    return window.localStorage.getItem(TOKEN_KEY)
  } catch {
    return null
  }
}

let token = readStoredToken()
let onUnauthorized: (() => void) | null = null

export const getToken = (): string | null => token

export const setToken = (next: string | null): void => {
  token = next || null
  try {
    if (token) window.localStorage.setItem(TOKEN_KEY, token)
    else window.localStorage.removeItem(TOKEN_KEY)
  } catch {
    // Storage can be blocked (private mode); the in-memory token still works for this tab.
  }
}

export const setUnauthorizedHandler = (fn: (() => void) | null): void => {
  onUnauthorized = fn
}

const fallbackMessage = (status: number): string => {
  if (status === 502 || status === 503 || status === 504) return 'The server is unavailable right now. Try again in a moment.'
  if (status >= 500) return 'The server hit an error.'
  if (status === 404) return 'Not found.'
  return `Request failed (${status}).`
}

interface RequestOptions {
  method?: string
  body?: unknown
  auth?: boolean
  query?: Record<string, string | number | null | undefined>
}

/**
 * auth: true attaches the token, false never does (login/register and public reads).
 * A 401 only ends the session when a token was actually sent with the request.
 */
export async function request<T> (path: string, { method = 'GET', body, auth = true, query }: RequestOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' }
  const sentToken = auth ? token : null
  if (sentToken) headers.Authorization = `Bearer ${sentToken}`

  // Strict body schemas reject a missing body, so mutating calls always send at least `{}`.
  const hasBody = method !== 'GET' && method !== 'HEAD'
  if (hasBody) headers['Content-Type'] = 'application/json'

  let url = BASE + path
  if (query) {
    const params = new URLSearchParams()
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') params.set(key, String(value))
    }
    const qs = params.toString()
    if (qs) url += `?${qs}`
  }

  let res: Response
  try {
    res = await fetch(url, { method, headers, body: hasBody ? JSON.stringify(body ?? {}) : undefined })
  } catch {
    throw new ApiError({ code: 'NETWORK_ERROR', message: 'Cannot reach the server. Check your connection.' })
  }

  let data = null
  const text = await res.text().catch(() => '')
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = null
    }
  }

  if (!res.ok) {
    if (res.status === 401 && sentToken) {
      setToken(null)
      if (onUnauthorized) onUnauthorized()
    }
    const err = data && data.error
    throw new ApiError({
      status: res.status,
      code: err?.code || `HTTP_${res.status}`,
      message: err?.message || fallbackMessage(res.status),
      details: err?.details
    })
  }

  if (data === null && text) {
    throw new ApiError({ status: res.status, code: 'BAD_RESPONSE', message: 'The server sent an unexpected response.' })
  }
  return data
}

export const api = {
  register: (username: string, password: string) => request<AuthResult>('/auth/register', { method: 'POST', body: { username, password }, auth: false }),
  login: (username: string, password: string) => request<AuthResult>('/auth/login', { method: 'POST', body: { username, password }, auth: false }),
  me: () => request<Me>('/auth/me'),

  wallet: () => request<{ balance: number }>('/wallet'),
  ledger: ({ limit = 20, beforeId }: { limit?: number, beforeId?: number | null } = {}) => request<LedgerPage>('/wallet/ledger', { query: { limit, beforeId } }),
  faucet: () => request<FaucetResult>('/wallet/faucet', { method: 'POST', body: {} }),

  slotModel: () => request<ModelInfo>('/slots/model', { auth: false }),
  spin: (amount: number) => request<SpinResponse>('/slots/spins', { method: 'POST', body: { amount } }),
  spins: ({ limit = 20, beforeId }: { limit?: number, beforeId?: number | null } = {}) => request<SpinPage>('/slots/spins', { query: { limit, beforeId } }),
  seed: () => request<SeedState>('/slots/seed'),
  rotateSeed: (body: { clientSeed?: string }) => request<RotateResult>('/slots/seed/rotate', { method: 'POST', body }),

  adminSettings: () => request<{ settings: Settings }>('/admin/settings'),
  updateAdminSettings: (patch: Partial<Settings>) => request<{ settings: Settings }>('/admin/settings', { method: 'PATCH', body: patch }),
  adminStats: () => request<AdminStats>('/admin/stats')
}
