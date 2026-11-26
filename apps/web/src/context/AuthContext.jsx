import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { api, getToken, setToken, setUnauthorizedHandler } from '../api/client.js'

const AuthContext = createContext(null)

export function AuthProvider ({ children }) {
  const navigate = useNavigate()
  const location = useLocation()
  const locationRef = useRef(location)
  useEffect(() => { locationRef.current = location }, [location])

  const [user, setUser] = useState(null)
  const [balance, setBalance] = useState(null)
  const [status, setStatus] = useState(() => (getToken() ? 'loading' : 'ready'))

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

  const startSession = useCallback(async (result) => {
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

  const login = useCallback(async (username, password) => startSession(await api.login(username, password)), [startSession])
  const register = useCallback(async (username, password) => startSession(await api.register(username, password)), [startSession])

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

export const useAuth = () => {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
