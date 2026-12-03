// The deck is drawn in one coordinate system (viewBox 0 0 1000 780, y down) shared by the SVG
// plinth, the HTML platter and the SVG tonearm. Angles are in degrees, measured like SVG
// rotate(): 0 points right, 90 points down.

export const VIEW = { w: 1000, h: 780, top: 740 } // plinth top surface ends at y=740, the front lip below
export const CENTER = { x: 400, y: 372 } // spindle
export const R = {
  platter: 330,
  record: 306, // a 12" LP
  label: 102, // 100 mm label on a 302 mm disc
  leadIn: 296, // where the music starts
  musicEnd: 140, // where the last groove ends
  runout: 128, // the locked groove
}
export const PIVOT = { x: 842, y: 150 }
export const ARM_LENGTH = 430 // pivot to stylus

/** Platter speed. 45 rpm: a real speed, and it reads as turning where 33 1/3 looked sluggish. */
export const RPM = 45
export const REV_S = 60 / RPM // one revolution, in seconds

export const REST_ANGLE = 90 // pointing straight down onto the arm rest
export const DRAG_MIN = 86
export const DRAG_MAX = 142

const toRad = (d: number) => (d * Math.PI) / 180
const toDeg = (r: number) => (r * 180) / Math.PI

const d = Math.hypot(CENTER.x - PIVOT.x, CENTER.y - PIVOT.y)
const towardCenter = toDeg(Math.atan2(CENTER.y - PIVOT.y, CENTER.x - PIVOT.x))

/** Stylus position for an arm angle. */
export function stylus(angle: number) {
  return { x: PIVOT.x + ARM_LENGTH * Math.cos(toRad(angle)), y: PIVOT.y + ARM_LENGTH * Math.sin(toRad(angle)) }
}

/** Distance from the spindle to the stylus at an arm angle. */
export function radiusAt(angle: number) {
  const s = stylus(angle)
  return Math.hypot(s.x - CENTER.x, s.y - CENTER.y)
}

/** Arm angle that puts the stylus at radius r (on the side of the record nearest the rest). */
export function angleFor(r: number) {
  const c = (d * d + ARM_LENGTH * ARM_LENGTH - r * r) / (2 * d * ARM_LENGTH)
  return towardCenter - toDeg(Math.acos(Math.max(-1, Math.min(1, c))))
}

export const LEAD_IN_ANGLE = angleFor(R.leadIn)
export const MUSIC_END_ANGLE = angleFor(R.musicEnd)
export const RUNOUT_ANGLE = angleFor(R.runout)

/** True when the stylus is over the grooved part of the record. */
export function overGrooves(angle: number) {
  const r = radiusAt(angle)
  return r <= R.record - 4 && r >= R.runout
}

/** Where in the song (0..1) a stylus at this angle is. Dropping in the lead-in counts as the start. */
export function songFraction(angle: number) {
  const r = radiusAt(angle)
  const f = (R.leadIn - r) / (R.leadIn - R.musicEnd)
  return f < 0.04 ? 0 : Math.min(1, f)
}

/** Arm angle for a point in the song. */
export function angleForFraction(f: number) {
  return angleFor(R.leadIn - Math.max(0, Math.min(1, f)) * (R.leadIn - R.musicEnd))
}
