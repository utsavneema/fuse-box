import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useAuth } from '../context/AuthContext.tsx'
import { Loading } from './ui.tsx'
import { empty, page } from '../ui/styles.ts'

export default function RequireAuth ({ admin = false, children }: { admin?: boolean, children: ReactNode }) {
  const { user, status, isAdmin } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <Loading>Restoring your session…</Loading>
  if (!user) return <Navigate to='/login' replace state={{ from: location }} />
  if (admin && !isAdmin) {
    return (
      <div className={page}>
        <section className={empty}>
          <h1>Authorised personnel only</h1>
          <p className='text-muted'>This panel needs the admin role. Log in as <code>admin</code> to open it.</p>
        </section>
      </div>
    )
  }
  return children
}
