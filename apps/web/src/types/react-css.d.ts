import 'react'

// Inline styles set CSS custom properties (--line, --cols, --strip-cells, --delay) next to regular properties.
declare module 'react' {
  interface CSSProperties {
    [property: `--${string}`]: string | number | undefined
  }
}
