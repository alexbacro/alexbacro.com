import { memo } from 'react'
import { squareToCoords, type Color } from '../lib/chess'
import type { Arrow } from '../lessons/types'

export type ArrowColor = NonNullable<Arrow['color']> | 'orange'
export interface BoardArrow {
  from: string
  to: string
  color?: ArrowColor
}

// Geometry in square units (the SVG viewBox is 8x8, so arrows stay crisp at any size).
// Modelled on chess.com's analysis arrows: a flat semi-transparent polygon (shaft + head drawn
// as one shape so overlaps don't double the opacity), starting at the origin square's centre,
// and an L-shaped arrow for knight moves.
const SHAFT = 0.22
const HEAD_W = 0.5
const HEAD_L = 0.42
const TIP_PAST_CENTER = 0.06

function straight(len: number) {
  const h = SHAFT / 2
  const b = len - HEAD_L
  return `0,${-h} ${b},${-h} ${b},${-HEAD_W / 2} ${len},0 ${b},${HEAD_W / 2} ${b},${h} 0,${h}`
}

// Canonical knight L: from (0,0) two squares along +y, then one along +x.
function knight() {
  const h = SHAFT / 2
  const tip = 1 + TIP_PAST_CENTER
  const b = tip - HEAD_L
  return `${-h},0 ${-h},${2 + h} ${b},${2 + h} ${b},${2 + HEAD_W / 2} ${tip},2 ${b},${2 - HEAD_W / 2} ${b},${2 - h} ${h},${2 - h} ${h},0`
}

function ArrowShape({ a, orientation }: { a: BoardArrow; orientation: Color }) {
  const [c1, r1] = squareToCoords(a.from, orientation)
  const [c2, r2] = squareToCoords(a.to, orientation)
  const x1 = c1 + 0.5
  const y1 = r1 + 0.5
  const dx = c2 - c1
  const dy = r2 - r1
  const cls = `arrow arrow-${a.color ?? 'green'}`
  const isKnight = (Math.abs(dx) === 1 && Math.abs(dy) === 2) || (Math.abs(dx) === 2 && Math.abs(dy) === 1)
  if (isKnight) {
    // map canonical axes: y -> the long leg's direction, x -> the short leg's direction
    const longX = Math.abs(dx) === 2
    const ly: [number, number] = longX ? [Math.sign(dx), 0] : [0, Math.sign(dy)]
    const lx: [number, number] = longX ? [0, Math.sign(dy)] : [Math.sign(dx), 0]
    return <polygon className={cls} points={knight()} transform={`matrix(${lx[0]} ${lx[1]} ${ly[0]} ${ly[1]} ${x1} ${y1})`} />
  }
  const len = Math.hypot(dx, dy) + TIP_PAST_CENTER
  const angle = (Math.atan2(dy, dx) * 180) / Math.PI
  return <polygon className={cls} points={straight(len)} transform={`translate(${x1} ${y1}) rotate(${angle})`} />
}

export const Arrows = memo(function Arrows({ arrows, orientation }: { arrows: BoardArrow[]; orientation: Color }) {
  if (!arrows.length) return null
  return (
    <svg className="arrows" viewBox="0 0 8 8" aria-hidden>
      {arrows
        .filter((a) => a.from !== a.to)
        .map((a, i) => (
          <ArrowShape key={`${a.from}${a.to}${i}`} a={a} orientation={orientation} />
        ))}
    </svg>
  )
})
