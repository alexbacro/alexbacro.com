import { Chess } from 'chess.js'
import { piecesFromGame, isLightSquare, SQUARES, type Pieces } from '../lib/chess'
import { href, linkTo } from '../lib/router'
import { course } from '../lessons'

const VIENNA_START = (() => {
  const g = new Chess()
  for (const san of ['e4', 'e5', 'Nc3']) g.move(san)
  return piecesFromGame(g)
})()

/** A static, non-interactive board drawn from a slice of squares. */
function MiniBoard({ pieces, files, ranks, className }: { pieces: Pieces; files: string; ranks: string; className: string }) {
  const squares = SQUARES.filter((sq) => files.includes(sq[0]) && ranks.includes(sq[1]))
  return (
    <div className={className} style={{ gridTemplateColumns: `repeat(${files.length}, 1fr)` }} aria-hidden>
      {squares.map((sq) => {
        const p = pieces.get(sq)
        return (
          <span key={sq} className={`mini-sq ${isLightSquare(sq) ? 'light' : 'dark'}`}>
            {p && <span className={`piece ${p}`} />}
          </span>
        )
      })}
    </div>
  )
}

const LONE_KING: Pieces = new Map([['d2', 'wK']])

/** The two ways out of the free board, each drawn like what it opens. */
export function CoursePanels() {
  return (
    <nav className="course-panels" aria-label="More chess">
      <a className="panel-vienna" href={href('vienna')} onClick={linkTo('vienna')}>
        <MiniBoard className="mini-board" pieces={VIENNA_START} files="abcdefgh" ranks="87654321" />
        <span className="panel-text">
          <span className="panel-title">Vienna Game</span>
          <span className="panel-line">
            Learn {course.lines.length} lines for White after 1.e4 e5 2.Nc3, then drill them.
          </span>
        </span>
      </a>
      <a className="panel-chill" href={href('chill')} onClick={linkTo('chill')}>
        <MiniBoard className="mini-field" pieces={LONE_KING} files="bcde" ranks="321" />
        <span className="panel-text">
          <span className="panel-title">Chill</span>
          <span className="panel-line">An empty board and one king. Walk it around.</span>
        </span>
      </a>
    </nav>
  )
}
