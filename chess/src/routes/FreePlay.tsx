import { Chess, type Move } from 'chess.js'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Board } from '../components/Board'
import { MoveList } from '../components/MoveList'
import { SoundToggle } from '../components/SoundToggle'
import { checkSquare, gameResult, legalDests, piecesFromGame, tryMove, type Color } from '../lib/chess'
import { soundForMove } from '../lib/playMove'
import { href, linkTo } from '../lib/router'

function replay(sans: string[], upto: number) {
  const g = new Chess()
  let last: Move | null = null
  for (let i = 0; i < upto; i++) last = g.move(sans[i])
  return { game: g, last }
}

export function FreePlay() {
  const [sans, setSans] = useState<string[]>([])
  const [ply, setPly] = useState(0)
  const [orientation, setOrientation] = useState<Color>('w')

  const { game, last } = useMemo(() => replay(sans, ply), [sans, ply])
  const pieces = useMemo(() => piecesFromGame(game), [game])
  const result = gameResult(game)
  const dests = useMemo(() => (result ? new Map() : legalDests(game)), [game, result])

  const onMove = useCallback(
    (from: string, to: string, promotion?: string) => {
      const g = replay(sans, ply).game
      const m = tryMove(g, from, to, promotion)
      if (!m) return
      soundForMove(g, m)
      setSans([...sans.slice(0, ply), m.san])
      setPly(ply + 1)
    },
    [sans, ply],
  )

  const jump = useCallback(
    (to: number) => {
      const target = Math.max(0, Math.min(sans.length, to))
      if (target === ply) return
      if (target === ply + 1) {
        const r = replay(sans, target)
        if (r.last) soundForMove(r.game, r.last)
      }
      setPly(target)
    },
    [sans, ply],
  )

  const reset = () => {
    setSans([])
    setPly(0)
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest('input, textarea, [role="dialog"]')) return
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'ArrowLeft') jump(ply - 1)
      else if (e.key === 'ArrowRight') jump(ply + 1)
      else if (e.key === 'Home') jump(0)
      else if (e.key === 'End') jump(sans.length)
      else if (e.key === 'f') setOrientation((o) => (o === 'w' ? 'b' : 'w'))
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [jump, ply, sans.length])

  const status = result ?? `${game.turn() === 'w' ? 'White' : 'Black'} to move${game.inCheck() ? ', in check' : ''}`

  return (
    <div className="layout">
      <div className="board-area">
        <Board
          pieces={pieces}
          orientation={orientation}
          dests={dests}
          onMove={onMove}
          lastMove={last ? [last.from, last.to] : null}
          check={checkSquare(game)}
        />
      </div>
      <aside className="sidebar">
        <header className="side-head">
          <h1>Board</h1>
          <nav className="links">
            <a href="/">Alex Bacro</a>
            <a href={href('vienna')} onClick={linkTo('vienna')}>
              Vienna course
            </a>
            <a href={href('chill')} onClick={linkTo('chill')}>
              Chill
            </a>
          </nav>
        </header>
        <p className={`status${result ? ' over' : ''}`} aria-live="polite">
          {status}
        </p>
        <MoveList sans={sans} current={ply} onJump={jump} />
        <div className="toolbar">
          <button type="button" className="btn" onClick={() => jump(0)} disabled={ply === 0} aria-label="First move" title="First (Home)">
            «
          </button>
          <button type="button" className="btn" onClick={() => jump(ply - 1)} disabled={ply === 0} aria-label="Previous move" title="Back (←)">
            ‹
          </button>
          <button type="button" className="btn" onClick={() => jump(ply + 1)} disabled={ply >= sans.length} aria-label="Next move" title="Forward (→)">
            ›
          </button>
          <button type="button" className="btn" onClick={() => jump(sans.length)} disabled={ply >= sans.length} aria-label="Last move" title="Last (End)">
            »
          </button>
          <span className="spacer" />
          <button type="button" className="btn" onClick={() => setOrientation((o) => (o === 'w' ? 'b' : 'w'))} title="Flip board (F)">
            Flip
          </button>
          <button type="button" className="btn" onClick={reset} disabled={sans.length === 0}>
            Reset
          </button>
          <SoundToggle />
        </div>
        <p className="hint-text">Drag or click to move. Right-click to draw arrows (Shift, Ctrl, Alt for colours). Arrow keys step through moves.</p>
      </aside>
    </div>
  )
}
