import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../context/AuthContext.jsx'
import { Loading } from './ui.jsx'

export default function RequireAuth ({ admin = false, children }) {
  const { user, status, isAdmin } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <Loading>Restoring your session…</Loading>
  if (!user) return <Navigate to='/login' replace state={{ from: location }} />
  if (admin && !isAdmin) {
    return (
      <div className='page'>
        <section className='plate empty'>
          <h1>Authorised personnel only</h1>
          <p className='muted'>This panel needs the admin role. Log in as <code>admin</code> to open it.</p>
        </section>
      </div>
    )
  }
  return children
}
