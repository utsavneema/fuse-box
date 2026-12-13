// Shared Tailwind class sets. Built from literal strings so Tailwind's scanner sees every class.
export const cx = (...parts: Array<string | false | null | undefined>): string => parts.filter(Boolean).join(' ')

export const mono = 'font-mono tabular-nums'
export const muted = 'text-muted'
export const small = 'text-[13px]'
export const link = 'text-amber hover:underline'

// Plates: brushed gunmetal with corner rivets (the `plate` utility). Padding is set per use.
export const platePad = 'p-[18px] upto-640:p-3.5'
export const plate = cx('plate', platePad)

export const page = 'flex flex-col gap-[18px] min-w-0'
export const pageHead = 'flex justify-between items-end gap-3 flex-wrap'
export const pageTitle = 'text-[28px] font-bold tracking-[0.04em] uppercase'
export const panelHead = 'flex justify-between items-center gap-2.5 flex-wrap mb-3'
export const panelTitle = 'text-[14px] font-bold tracking-[0.14em] uppercase text-[#cfd5db]'
export const panelTitleAlone = cx(panelTitle, 'mb-3')
export const panelSubtitle = 'text-[13px] font-bold tracking-[0.12em] uppercase'
export const sectionTitle = 'text-[13px] font-bold tracking-[0.16em] uppercase text-amber'
export const stack = 'flex flex-col gap-3 min-w-0'
export const empty = 'plate flex flex-col items-start gap-3 p-7 upto-640:p-3.5'
export const emptyRow = 'py-3'
export const hideSm = 'upto-640:hidden'
export const showSm = 'hidden upto-640:inline'

type BtnVariant = 'primary' | 'ghost' | 'ok' | 'bad'
type BtnSize = 'md' | 'sm' | 'lg' | 'table'

const BTN_VARIANT: Record<BtnVariant, string> = {
  primary: 'bg-[linear-gradient(180deg,var(--color-amber-2),var(--color-amber))] text-amber-ink border-[#c98a00] shadow-[0_2px_0_#6b4a00] not-disabled:hover:bg-[linear-gradient(180deg,#ffd66b,#ffbb1a)]',
  ghost: 'bg-[rgba(255,255,255,0.03)] border-edge-2 text-fg not-disabled:hover:bg-[rgba(255,255,255,0.07)]',
  ok: 'bg-[rgba(70,224,138,0.12)] border-[rgba(70,224,138,0.5)] text-win',
  bad: 'bg-[rgba(255,90,95,0.12)] border-[rgba(255,90,95,0.5)] text-lose'
}

const BTN_SIZE: Record<BtnSize, string> = {
  md: 'px-4 py-[9px]',
  sm: 'px-2.5 py-[5px] text-[13px]',
  lg: 'px-5 py-3 text-[16px]',
  table: 'px-[9px] py-1 text-[13px]'
}

export const btn = (variant: BtnVariant, size: BtnSize = 'md', extra?: string): string => cx(
  'inline-flex items-center justify-center gap-2 rounded-control border font-semibold tracking-[0.04em] cursor-pointer whitespace-nowrap [transition:background_0.15s,border-color_0.15s,transform_0.08s] not-disabled:active:[transform:translateY(1px)] disabled:opacity-55 disabled:cursor-not-allowed',
  BTN_VARIANT[variant],
  BTN_SIZE[size],
  extra
)

export const chipBase = 'inline-flex items-center justify-center px-[11px] py-[5px] min-w-11 rounded-sm border border-edge-2 bg-[linear-gradient(180deg,#2a3036,#1d2126)] text-fg cursor-pointer shadow-[0_2px_0_#0b0d10] not-disabled:hover:border-amber not-disabled:active:[transform:translateY(1px)] not-disabled:active:shadow-[0_1px_0_#0b0d10] disabled:opacity-45 disabled:cursor-not-allowed'
export const chip = cx(chipBase, 'text-[13px] font-semibold')

export const form = 'flex flex-col gap-3.5'
export const field = 'flex flex-col gap-1.5 min-w-0'
export const fieldLabel = 'text-[11px] font-bold tracking-[0.14em] uppercase text-muted'
export const inputBase = 'w-full min-w-0 px-3 py-2.5 rounded-control border border-edge-2 bg-well shadow-[inset_0_2px_5px_rgba(0,0,0,0.6)] focus:outline-none focus:border-amber focus:shadow-[inset_0_2px_5px_rgba(0,0,0,0.6),0_0_0_3px_rgba(255,179,0,0.18)] disabled:opacity-60'
export const input = cx(inputBase, 'text-fg')
export const formActions = 'flex items-center gap-2.5 flex-wrap'

export const swatch = 'w-2.5 h-2.5 rounded-[2px] [background:var(--line)] shadow-[0_0_6px_var(--line)] flex-none'

export const statLabel = 'text-[11px] font-bold tracking-[0.14em] uppercase text-muted'

// Tables: every cell carries its own classes (right-aligned numbers, tighter on phones).
const cell = 'px-2.5 py-2 upto-640:px-1 upto-640:py-[7px]'
export const table = 'w-full border-collapse text-[14px]'
export const tableWrap = 'w-full overflow-x-auto [-webkit-overflow-scrolling:touch]'
export const th = (num = false, extra?: string): string => cx(cell, num ? 'text-right' : 'text-left', 'text-[11px] font-bold tracking-[0.12em] uppercase text-muted border-b border-edge whitespace-nowrap upto-640:tracking-[0.06em]', extra)
export const td = (num = false, extra?: string): string => cx(cell, num && 'text-right', 'border-b border-rule align-middle', extra)
