import { Link, NavLink, Outlet } from 'react-router'
import { useAuth } from '../context/AuthContext.jsx'
import { formatCredits } from '../lib/format.js'
import { BrandMark } from './Brand.jsx'

const navClass = ({ isActive }) => `nav-link${isActive ? ' active' : ''}`

export default function Layout () {
  const { user, balance, isAdmin, logout } = useAuth()

  return (
    <div className='app'>
      <header className='topbar'>
        <div className='topbar-inner'>
          <Link to='/' className='brand' aria-label='Fuse Box home'>
            <BrandMark />
            <span className='wordmark'>FUSE<span className='wordmark-box'>BOX</span></span>
          </Link>

          <nav className='nav' aria-label='Main'>
            <NavLink to='/' end className={navClass}><span className='led' aria-hidden='true' />Play</NavLink>
            <NavLink to='/history' className={navClass}><span className='led' aria-hidden='true' />History</NavLink>
            <NavLink to='/fairness' className={navClass}><span className='led' aria-hidden='true' />Fairness</NavLink>
            <NavLink to='/wallet' className={navClass}><span className='led' aria-hidden='true' />Wallet</NavLink>
            {isAdmin && <NavLink to='/admin' className={navClass}><span className='led' aria-hidden='true' />Admin</NavLink>}
          </nav>

          <div className='account'>
            {user
              ? (
                <>
                  <Link to='/wallet' className='meter' title='Balance (credits)'>
                    <span className='meter-value mono'>{formatCredits(balance)}</span>
                    <span className='meter-unit'>CR</span>
                  </Link>
                  <span className='username' title={user.username}>{user.username}</span>
                  <button type='button' className='btn btn-ghost btn-sm logout' onClick={logout} aria-label='Log out' title='Log out'>
                    <svg className='logout-icon' viewBox='0 0 16 16' aria-hidden='true'>
                      <path d='M8 1.5v6M4.4 3.6a5.5 5.5 0 1 0 7.2 0' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' />
                    </svg>
                    <span className='logout-text'>Log out</span>
                  </button>
                </>
                )
              : <Link to='/login' className='btn btn-primary btn-sm'>Log in</Link>}
          </div>
        </div>
        <div className='hazard' aria-hidden='true' />
        <div className='playmoney'>Play money only — no real money</div>
      </header>

      <main className='main'>
        <Outlet />
      </main>

      <footer className='footer'>
        Fuse Box is a provably-fair demo slot. Credits have no value and cannot be bought or withdrawn.
      </footer>
    </div>
  )
}
