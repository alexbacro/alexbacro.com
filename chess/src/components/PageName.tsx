import type { ReactNode } from 'react'

/** The page-level way home: "Alex Bacro" top-left, with an optional small link beneath it. */
export function PageName({ children }: { children?: ReactNode }) {
  return (
    <header className="page-name">
      <home-name></home-name>
      {children && <div className="page-sub">{children}</div>}
    </header>
  )
}
