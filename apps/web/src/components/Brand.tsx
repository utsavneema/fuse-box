export function BrandMark ({ className = '' }: { className?: string }) {
  return (
    <svg className={`w-8 h-8 flex-none [filter:drop-shadow(0_0_6px_rgba(255,179,0,0.35))] upto-420:w-[26px] upto-420:h-[26px] ${className}`} viewBox='0 0 32 32' aria-hidden='true'>
      <rect width='32' height='32' rx='6' fill='#161a1f' />
      <rect x='11' y='3.5' width='10' height='25' rx='2' fill='#ffb300' />
      <rect x='13' y='8.5' width='6' height='15' rx='1' fill='#241b05' />
      <path d='M16 9.5 L14.4 13 L17.6 16 L14.4 19 L16 22.5' stroke='#37e8ff' strokeWidth='1.6' fill='none' strokeLinejoin='round' />
      <path d='M11 7 h10 M11 25 h10' stroke='#7a5200' strokeWidth='1' />
    </svg>
  )
}
