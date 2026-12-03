import { useEffect, useRef } from 'react'

/** Move list in numbered pairs. `current` is the number of plies shown on the board. */
export function MoveList({
  sans,
  current,
  onJump,
  firstPlyBlack = false,
}: {
  sans: string[]
  current: number
  onJump?: (ply: number) => void
  firstPlyBlack?: boolean
}) {
  const ref = useRef<HTMLOListElement>(null)
  useEffect(() => {
    const el = ref.current?.querySelector('.ply.current')
    el?.scrollIntoView({ block: 'nearest' })
  }, [current, sans.length])
  const offset = firstPlyBlack ? 1 : 0
  const rows: { n: number; w?: number; b?: number }[] = []
  for (let i = 0; i < sans.length; i++) {
    const idx = i + offset
    const n = Math.floor(idx / 2) + 1
    if (!rows.length || rows[rows.length - 1].n !== n) rows.push({ n })
    rows[rows.length - 1][idx % 2 === 0 ? 'w' : 'b'] = i
  }
  const cell = (i: number | undefined) => {
    if (i === undefined) return <span className="ply empty">{rows.length ? '…' : ''}</span>
    const cls = `ply${i + 1 === current ? ' current' : ''}`
    return onJump ? (
      <button type="button" className={cls} onClick={() => onJump(i + 1)}>
        {sans[i]}
      </button>
    ) : (
      <span className={cls}>{sans[i]}</span>
    )
  }
  return (
    <ol ref={ref} className="movelist" aria-label="Moves">
      {rows.length === 0 && <li className="empty-note">Your moves appear here as you play.</li>}
      {rows.map((r) => (
        <li key={r.n}>
          <span className="num">{r.n}.</span>
          {cell(r.w)}
          {r.b !== undefined ? cell(r.b) : <span className="ply empty" />}
        </li>
      ))}
    </ol>
  )
}
