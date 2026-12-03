import { Chess, type Move } from 'chess.js'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Board } from '../components/Board'
import { MoveList } from '../components/MoveList'
import { SoundToggle } from '../components/SoundToggle'
import { checkSquare, gameResult, legalDests, piecesFromGame, tryMove, type Color } from '../lib/chess'
import { ignoreKey, navSound, navTarget } from '../lib/nav'
import { soundForMove } from '../lib/playMove'
import { playSound } from '../lib/sound'
import { CoursePanels } from '../components/CoursePanels'
import { PageName } from '../components/PageName'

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

  /** Show position `to` (a view only; moves are never erased) with one sound. */
  const jump = useCallback(
    (to: number) => {
      const target = Math.max(0, Math.min(sans.length, to))
      const sound = navSound(sans, ply, target)
      if (!sound) return
      playSound(sound)
      setPly(target)
    },
    [sans, ply],
  )

  const reset = () => {
    setSans([])
    setPly(0)
  }

  // Arrow keys work anywhere on the page (chess.com style): ← → step, ↑ start, ↓ latest.
  // Holding a key repeats through the browser's key repeat, one sound per step.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (ignoreKey(e)) return
      const target = navTarget(e.key, ply, sans.length)
      if (target !== null) jump(target)
      else if (e.key === 'f' && !e.repeat) setOrientation((o) => (o === 'w' ? 'b' : 'w'))
      else return
      e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [jump, ply, sans.length])

  const status = result ?? `${game.turn() === 'w' ? 'White' : 'Black'} to move${game.inCheck() ? ', in check' : ''}`

  return (
    <div className="layout">
      <PageName />
      <div className="board-area">
        <Board
          pieces={pieces}
          orientation={orientation}
          dests={dests}
          onMove={onMove}
          lastMove={last ? [last.from, last.to] : null}
          check={checkSquare(game)}
          align="center"
        />
      </div>
      <aside className="sidebar">
        <header className="side-head">
          <h1>Board</h1>
          <p className={`status${result ? ' over' : ''}`} aria-live="polite">
            {status}
          </p>
        </header>
        <MoveList sans={sans} current={ply} onJump={jump} />
        <div className="toolbar">
          <button type="button" className="btn" onClick={() => jump(0)} disabled={ply === 0} aria-label="Start position" title="Start (↑)">
            «
          </button>
          <button type="button" className="btn" onClick={() => jump(ply - 1)} disabled={ply === 0} aria-label="Previous move" title="Back (←)">
            ‹
          </button>
          <button type="button" className="btn" onClick={() => jump(ply + 1)} disabled={ply >= sans.length} aria-label="Next move" title="Forward (→)">
            ›
          </button>
          <button type="button" className="btn" onClick={() => jump(sans.length)} disabled={ply >= sans.length} aria-label="Latest move" title="Latest (↓)">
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
        <p className="hint-text">
          <span className="keys">
            Drag or click to move. Right-click draws arrows. ← and → step through the moves, ↑ jumps to the start and ↓ to the latest.
          </span>
          <span className="touch">Drag or tap to move. The buttons step through the moves.</span>
        </p>
        <CoursePanels />
        <p className="credit">
          Pieces by Colin M.L. Burnett (CC BY-SA 3.0). Sounds from a recording by simone_ds (CC0).
        </p>
      </aside>
    </div>
  )
}
