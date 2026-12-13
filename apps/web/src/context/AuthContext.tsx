import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import type { Dispatch, ReactNode, SetStateAction } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { api, getToken, setToken, setUnauthorizedHandler } from '../api/client.ts'
import type { AuthResult, User } from '../api/types.ts'

export interface AuthValue {
  user: User | null
  balance: number | null
  status: 'loading' | 'ready'
  isAdmin: boolean
  login: (username: string, password: string) => Promise<User>
  register: (username: string, password: string) => Promise<User>
  logout: () => void
  setBalance: Dispatch<SetStateAction<number | null>>
  refreshBalance: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider ({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const location = useLocation()
  const locationRef = useRef(location)
  useEffect(() => { locationRef.current = location }, [location])

  const [user, setUser] = useState<User | null>(null)
  const [balance, setBalance] = useState<number | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready'>(() => (getToken() ? 'loading' : 'ready'))

  const clearSession = useCallback(() => {
    setToken(null)
    setUser(null)
    setBalance(null)
    setStatus('ready')
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => {
      clearSession()
      const from = locationRef.current
      if (from.pathname !== '/login') navigate('/login', { replace: true, state: { from, expired: true } })
    })
    return () => setUnauthorizedHandler(null)
  }, [clearSession, navigate])

  const loadMe = useCallback(async () => {
    const me = await api.me()
    setUser(me.user)
    setBalance(me.balance)
    return me
  }, [])

  // Restore a stored session once on boot.
  useEffect(() => {
    if (!getToken()) return
    let cancelled = false
    loadMe()
      .catch(() => {
        // A 401 is handled by the client; other failures keep the token so a reload can retry.
      })
      .finally(() => {
        if (!cancelled) setStatus('ready')
      })
    return () => { cancelled = true }
  }, [loadMe])

  const startSession = useCallback(async (result: AuthResult) => {
    setToken(result.token)
    setUser(result.user)
    // Login/register responses carry no balance, so read it once from /auth/me.
    try {
      await loadMe()
    } catch {
      // Balance stays unknown until the next spin or wallet read reports it.
    }
    setStatus('ready')
    return result.user
  }, [loadMe])

  const login = useCallback(async (username: string, password: string) => startSession(await api.login(username, password)), [startSession])
  const register = useCallback(async (username: string, password: string) => startSession(await api.register(username, password)), [startSession])

  const logout = useCallback(() => {
    clearSession()
    navigate('/login', { replace: true })
  }, [clearSession, navigate])

  const refreshBalance = useCallback(async () => {
    try {
      const w = await api.wallet()
      setBalance(w.balance)
    } catch {
      // Non-critical; the next spin response corrects it.
    }
  }, [])

  const value = useMemo(() => ({
    user,
    balance,
    status,
    isAdmin: user?.role === 'admin',
    login,
    register,
    logout,
    setBalance,
    refreshBalance
  }), [user, balance, status, login, register, logout, refreshBalance])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export const useAuth = (): AuthValue => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
