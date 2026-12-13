// Flat fills only: these render ~180 times inside the reel strips, and gradient/filter ids would
// collide across instances. Glow comes from a CSS drop-shadow keyed on the symbol's --glow colour.
import type { ComponentType } from 'react'

const NAMES: Record<string, string> = { FUSE: 'Fuse (wild)', SPARK: 'Spark', BATTERY: 'Battery', BULB: 'Bulb', PLUG: 'Plug', SWITCH: 'Switch' }

export const symbolName = (id: string): string => NAMES[id] || id

function Fuse () {
  return (
    <>
      <rect x='4' y='12' width='13' height='26' rx='3' fill='#a86f00' />
      <rect x='47' y='12' width='13' height='26' rx='3' fill='#a86f00' />
      <rect x='4' y='12' width='13' height='5' rx='2' fill='#ffd15c' />
      <rect x='47' y='12' width='13' height='5' rx='2' fill='#ffd15c' />
      <path d='M9 18 V36 M13 18 V36 M51 18 V36 M55 18 V36' stroke='#5c3d00' strokeWidth='1.4' />
      <rect x='16' y='16' width='32' height='18' rx='2' fill='#2b1f06' stroke='#ffb300' strokeWidth='1.6' />
      <rect x='18' y='18' width='28' height='2.5' rx='1' fill='#fff' opacity='0.18' />
      <polyline points='17,25 21,25 24,20 28,30 32,20 36,30 40,20 43,25 47,25' fill='none' stroke='#ff7a00' strokeWidth='4.5' strokeLinejoin='round' strokeLinecap='round' opacity='0.55' />
      <polyline points='17,25 21,25 24,20 28,30 32,20 36,30 40,20 43,25 47,25' fill='none' stroke='#fff3c4' strokeWidth='1.6' strokeLinejoin='round' strokeLinecap='round' />
      <rect x='9' y='41' width='46' height='17' rx='2.5' fill='#ffb300' />
      <path d='M9 41 h5 l-5 6 z M55 58 h-5 l5 -6 z' fill='#1a1405' opacity='0.85' />
      <text x='32' y='54' textAnchor='middle' fontSize='12.5' fontWeight='700' letterSpacing='1.6' fill='#1a1405' fontFamily='Chakra Petch, system-ui, sans-serif'>WILD</text>
    </>
  )
}

function Spark () {
  return (
    <>
      <path d='M39 3 L14 35 H29 L22 61 L50 25 H35 L44 3 Z' fill='#0f3c48' stroke='#2fe6ff' strokeWidth='2.6' strokeLinejoin='round' />
      <path d='M37 9 L21 31 H33 L29 48 L44 29 H31 L37 9 Z' fill='#2fe6ff' />
      <path d='M35 13 L27 25' stroke='#e6fdff' strokeWidth='2' strokeLinecap='round' />
      <path d='M8 14 L13 18 M10 24 H15 M52 42 L57 46 M50 50 L54 56 M55 34 H60' stroke='#2fe6ff' strokeWidth='2.2' strokeLinecap='round' />
    </>
  )
}

function Battery () {
  return (
    <>
      <rect x='25' y='4' width='14' height='7' rx='1.5' fill='#3ee07f' />
      <rect x='16' y='10' width='32' height='50' rx='5' fill='#0d2a19' stroke='#3ee07f' strokeWidth='3' />
      <rect x='21' y='45' width='22' height='9' rx='1.5' fill='#3ee07f' />
      <rect x='21' y='34' width='22' height='9' rx='1.5' fill='#3ee07f' />
      <rect x='21' y='23' width='22' height='9' rx='1.5' fill='#3ee07f' opacity='0.85' />
      <rect x='21' y='15' width='22' height='6' rx='1.5' fill='#3ee07f' opacity='0.25' />
      <path d='M28.5 18 h7 M32 14.5 v7' stroke='#d8ffe7' strokeWidth='1.8' strokeLinecap='round' />
      <rect x='20' y='12' width='3' height='44' rx='1.5' fill='#fff' opacity='0.12' />
    </>
  )
}

function Bulb () {
  return (
    <>
      <path d='M8 25 H12.5 M51.5 25 H56 M13 8 L16.5 11.5 M51 8 L47.5 11.5 M32 1.5 V5' stroke='#ffe14d' strokeWidth='2.4' strokeLinecap='round' />
      <path d='M32 8 C21 8 14.5 15.5 14.5 25 C14.5 32 19 36 22.5 40 L23.5 44 H40.5 L41.5 40 C45 36 49.5 32 49.5 25 C49.5 15.5 43 8 32 8 Z' fill='#3b3410' stroke='#ffe14d' strokeWidth='2.6' strokeLinejoin='round' />
      <circle cx='32' cy='24' r='10' fill='#ffe14d' opacity='0.32' />
      <path d='M26.5 39 V30 L29 25 L32 30 L35 25 L37.5 30 V39' fill='none' stroke='#fff8c9' strokeWidth='2' strokeLinejoin='round' strokeLinecap='round' />
      <path d='M20.5 22 C21.5 16 25 13 29 12' fill='none' stroke='#fff' strokeWidth='2' strokeLinecap='round' opacity='0.35' />
      <rect x='23' y='44' width='18' height='4.5' rx='1.2' fill='#aab3bc' />
      <rect x='23.5' y='49' width='17' height='4.5' rx='1.2' fill='#87909a' />
      <path d='M27 54 H37 L35 59 H29 Z' fill='#5e666f' />
    </>
  )
}

function Plug () {
  return (
    <>
      <rect x='21' y='5' width='6' height='17' rx='1.5' fill='#c9d0d7' />
      <rect x='37' y='5' width='6' height='17' rx='1.5' fill='#c9d0d7' />
      <rect x='22.5' y='7' width='1.6' height='13' fill='#fff' opacity='0.6' />
      <rect x='38.5' y='7' width='1.6' height='13' fill='#fff' opacity='0.6' />
      <path d='M15 21 H49 V33 C49 41 44 46 37 47 H27 C20 46 15 41 15 33 Z' fill='#ff4d5e' />
      <path d='M15 21 H49 V25 H15 Z' fill='#ff8a95' />
      <path d='M21 31 H43 M23 37 H41' stroke='#8a1622' strokeWidth='2' strokeLinecap='round' />
      <path d='M32 47 V52 C32 57 36 59 41 59 H58' fill='none' stroke='#ff4d5e' strokeWidth='5' strokeLinecap='round' />
    </>
  )
}

function Switch () {
  return (
    <>
      <rect x='13' y='4' width='38' height='56' rx='6' fill='#1e1833' stroke='#a98bff' strokeWidth='2.6' />
      <circle cx='32' cy='10' r='2.2' fill='#a98bff' />
      <circle cx='32' cy='54' r='2.2' fill='#a98bff' />
      <path d='M30.8 10 h2.4 M30.8 54 h2.4' stroke='#1e1833' strokeWidth='1' />
      <rect x='24' y='17' width='16' height='30' rx='8' fill='#0b0914' stroke='#6c58b8' strokeWidth='1.6' />
      <rect x='26.5' y='13' width='11' height='21' rx='5.5' fill='#a98bff' />
      <rect x='28.5' y='15' width='3' height='15' rx='1.5' fill='#fff' opacity='0.45' />
      <path d='M18 24 h3 M18 40 h3' stroke='#a98bff' strokeWidth='2' strokeLinecap='round' opacity='0.7' />
    </>
  )
}

const GLOW: Record<string, string> = {
  FUSE: '[--glow:rgba(255,150,0,0.6)]',
  SPARK: '[--glow:rgba(47,230,255,0.55)]',
  BATTERY: '[--glow:rgba(62,224,127,0.45)]',
  BULB: '[--glow:rgba(255,225,77,0.5)]',
  PLUG: '[--glow:rgba(255,77,94,0.45)]',
  SWITCH: '[--glow:rgba(169,139,255,0.45)]'
}

const ART: Record<string, ComponentType> = { FUSE: Fuse, SPARK: Spark, BATTERY: Battery, BULB: Bulb, PLUG: Plug, SWITCH: Switch }

export function SymbolIcon ({ id, className = '', label }: { id: string, className?: string, label?: string | boolean }) {
  const Art = ART[id]
  const a11y = label ? { role: 'img', 'aria-label': label === true ? symbolName(id) : label } : { 'aria-hidden': true }
  return (
    <svg viewBox='0 0 64 64' className={`block w-full h-full overflow-visible [filter:drop-shadow(0_0_3px_var(--glow,transparent))] ${GLOW[id] || ''} ${className}`} focusable='false' {...a11y}>
      {Art ? <Art /> : <text x='32' y='38' textAnchor='middle' fontSize='14' fill='currentColor'>{id}</text>}
    </svg>
  )
}
