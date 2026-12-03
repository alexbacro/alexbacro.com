import { placeholder } from './placeholder'
import type { Course } from './types'

// vienna.ts is written separately. Load it if present, otherwise fall back to the
// placeholder, so the app and tests build either way (no stub file needed).
const mods = import.meta.glob<{ vienna?: Course }>('./vienna.ts', { eager: true })
const found = Object.values(mods)[0]?.vienna

export const course: Course = found ?? placeholder
export const usingPlaceholder = !found
