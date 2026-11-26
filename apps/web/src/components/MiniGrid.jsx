import { SymbolIcon, symbolName } from './Symbols.jsx'

/** A small 3×3 picture of a spin. grid[reel][row]; `win` holds "reel:row" keys to highlight. */
export default function MiniGrid ({ grid, win, size = 'sm' }) {
  if (!Array.isArray(grid) || grid.length === 0) return <span className='muted'>—</span>
  const rows = grid[0].length
  const label = grid.map((col, i) => `Reel ${i + 1}: ${col.map(symbolName).join(', ')}`).join('. ')
  const cells = []
  for (let r = 0; r < rows; r++) {
    for (let i = 0; i < grid.length; i++) {
      const lit = win && win.has(`${i}:${r}`)
      cells.push(
        <span className={`mini-cell${lit ? ' is-lit' : ''}`} key={`${i}:${r}`}>
          <SymbolIcon id={grid[i][r]} />
        </span>
      )
    }
  }
  return (
    <span className={`mini-grid mini-${size}`} role='img' aria-label={label} style={{ '--cols': grid.length }}>
      {cells}
    </span>
  )
}
