import { useCallback, useMemo, useState } from 'react'
import { Board } from '../components/Board'
import type { Pieces } from '../lib/chess'
import { playSound } from '../lib/sound'
import { href, linkTo } from '../lib/router'

// A pure tactile toy: one white king you can put anywhere.
export function Chill() {
  const [sq, setSq] = useState('e1')
  const pieces: Pieces = useMemo(() => new Map([[sq, 'wK']]), [sq])
  const onMove = useCallback((_from: string, to: string, _p?: string, info?: { drag: boolean }) => {
    playSound(info?.drag ? 'place' : 'move')
    setSq(to)
  }, [])
  return (
    <div className="chill">
      <a className="back" href={href('')} onClick={linkTo('')}>
        ← Back
      </a>
      <div className="board-area">
        <Board pieces={pieces} dests="any" onMove={onMove} showDests={false} ariaLabel="Chill board with a white king" />
      </div>
    </div>
  )
}
