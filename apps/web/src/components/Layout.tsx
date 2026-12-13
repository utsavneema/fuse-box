import { Link, NavLink, Outlet } from 'react-router'
import { useAuth } from '../context/AuthContext.tsx'
import { formatCredits } from '../lib/format.ts'
import { btn, cx, mono } from '../ui/styles.ts'
import { BrandMark } from './Brand.tsx'

export const wordmark = 'font-bold text-[19px] tracking-[0.16em] leading-none inline-flex items-center gap-1.5 upto-420:text-[15px] upto-420:tracking-[0.1em] upto-420:gap-1'
export const wordmarkBox = 'text-amber-ink bg-amber pt-[3px] pr-[5px] pb-[2px] pl-[7px] rounded-[3px]'

const navLink = 'group inline-flex items-center gap-[7px] px-2.5 py-[7px] rounded-control font-semibold text-[13px] tracking-[0.08em] uppercase whitespace-nowrap upto-820:p-1.5 upto-820:text-[12px] upto-820:gap-[5px] upto-820:tracking-[0.04em]'
const navClass = ({ isActive }: { isActive: boolean }) => cx(navLink, isActive ? 'text-fg bg-[rgba(255,255,255,0.05)]' : 'text-muted hover:text-fg hover:bg-[rgba(255,255,255,0.03)]')
// The LED lights up on the active link (NavLink marks it aria-current="page").
const led = 'w-[7px] h-[7px] rounded-full bg-[#2a2f35] shadow-[inset_0_0_0_1px_#3b4249] flex-none group-aria-[current=page]:bg-amber group-aria-[current=page]:shadow-[0_0_8px_var(--color-amber)] upto-420:hidden'
const accountBtn = 'upto-420:px-2 upto-420:py-[5px]'

export default function Layout () {
  const { user, balance, isAdmin, logout } = useAuth()

  return (
    <div className='min-h-screen flex flex-col'>
      <header className='sticky top-0 z-20 bg-[linear-gradient(180deg,#1c2025,#14171b)] border-b border-black'>
        <div className="max-w-page mx-auto px-4 py-2.5 grid grid-cols-[auto_minmax(0,1fr)_auto] [grid-template-areas:'brand_nav_account'] items-center gap-[18px] upto-820:grid-cols-[auto_minmax(0,1fr)] upto-820:[grid-template-areas:'brand_account''nav_nav'] upto-820:gap-x-3 upto-820:gap-y-2 upto-820:pb-1.5">
          <Link to='/' className='[grid-area:brand] inline-flex items-center gap-2.5 upto-420:gap-1.5' aria-label='Fuse Box home'>
            <BrandMark />
            <span className={wordmark}>FUSE<span className={wordmarkBox}>BOX</span></span>
          </Link>

          <nav className='[grid-area:nav] flex gap-1 min-w-0 upto-820:justify-between' aria-label='Main'>
            <NavLink to='/' end className={navClass}><span className={led} aria-hidden='true' />Play</NavLink>
            <NavLink to='/history' className={navClass}><span className={led} aria-hidden='true' />History</NavLink>
            <NavLink to='/fairness' className={navClass}><span className={led} aria-hidden='true' />Fairness</NavLink>
            <NavLink to='/wallet' className={navClass}><span className={led} aria-hidden='true' />Wallet</NavLink>
            {isAdmin && <NavLink to='/admin' className={navClass}><span className={led} aria-hidden='true' />Admin</NavLink>}
          </nav>

          <div className='[grid-area:account] flex items-center gap-2.5 min-w-0 justify-end upto-420:gap-1.5'>
            {user
              ? (
                <>
                  <Link to='/wallet' className='inline-flex items-baseline gap-1.5 px-2.5 py-[5px] bg-[#0b0904] border border-[#3a2c08] rounded-control shadow-[inset_0_2px_6px_rgba(0,0,0,0.7)] whitespace-nowrap upto-420:px-[7px] upto-420:py-1' title='Balance (credits)'>
                    <span className={cx(mono, 'text-amber-2 font-semibold [text-shadow:0_0_8px_rgba(255,179,0,0.45)]')}>{formatCredits(balance)}</span>
                    <span className='text-[#8a6a1a] text-[11px] tracking-[0.1em] upto-420:hidden'>CR</span>
                  </Link>
                  <span className='text-muted text-[13px] max-w-[120px] overflow-hidden text-ellipsis whitespace-nowrap upto-420:max-w-[56px] upto-420:text-[12px]' title={user.username}>{user.username}</span>
                  <button type='button' className={btn('ghost', 'sm', accountBtn)} onClick={logout} aria-label='Log out' title='Log out'>
                    <svg className='hidden w-[15px] h-[15px] upto-420:block' viewBox='0 0 16 16' aria-hidden='true'>
                      <path d='M8 1.5v6M4.4 3.6a5.5 5.5 0 1 0 7.2 0' fill='none' stroke='currentColor' strokeWidth='1.8' strokeLinecap='round' />
                    </svg>
                    <span className='upto-420:hidden'>Log out</span>
                  </button>
                </>
                )
              : <Link to='/login' className={btn('primary', 'sm', accountBtn)}>Log in</Link>}
          </div>
        </div>
        <div className='h-[5px] bg-[repeating-linear-gradient(-45deg,var(--color-amber)_0_8px,#15171a_8px_16px)]' aria-hidden='true' />
        <div className='text-center text-[11px] tracking-[0.18em] uppercase text-[#9b8656] py-[3px] px-4 bg-[#0f1114]'>Play money only — no real money</div>
      </header>

      <main className='flex-1 w-full max-w-page mx-auto pt-[22px] px-4 pb-10'>
        <Outlet />
      </main>

      <footer className='text-center text-faint text-[12px] pt-[18px] px-4 pb-7 border-t border-[#15181c]'>
        Fuse Box is a provably-fair demo slot. Credits have no value and cannot be bought or withdrawn.
      </footer>
    </div>
  )
}
