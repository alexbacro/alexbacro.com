import { useCallback, useMemo, useState } from 'react'
import { Board } from '../components/Board'
import { PageName } from '../components/PageName'
import { kingDests } from '../lib/chess'
import type { Pieces } from '../lib/chess'
import { playSound } from '../lib/sound'
import { href, linkTo } from '../lib/router'

// A tactile toy: one white king on an empty board. It moves like a king, one square at a time.
export function Chill() {
  const [sq, setSq] = useState('e1')
  const pieces: Pieces = useMemo(() => new Map([[sq, 'wK']]), [sq])
  const dests = useMemo(() => new Map([[sq, kingDests(sq)]]), [sq])
  const onMove = useCallback(
    (from: string, to: string, _p?: string, info?: { drag: boolean }) => {
      if (from !== sq || !kingDests(sq).includes(to)) return
      playSound(info?.drag ? 'place' : 'move')
      setSq(to)
    },
    [sq],
  )
  return (
    <div className="chill">
      <PageName>
        <a href={href('')} onClick={linkTo('')}>
          Chess board
        </a>
      </PageName>
      <div className="board-area">
        <Board pieces={pieces} dests={dests} onMove={onMove} ariaLabel="Chill board with a white king" />
      </div>
    </div>
  )
}
