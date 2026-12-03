import { useSyncExternalStore } from 'react'
import type { MouseEvent } from 'react'

// Minimal path router under Vite's base ('/chess/'). Netlify rewrites /chess/* to index.html.
const BASE = import.meta.env.BASE_URL

export type Route = '' | 'chill' | 'vienna'

export function routeFromPath(pathname: string, base = BASE): Route | 'notfound' {
  const baseNoSlash = base.replace(/\/$/, '')
  let rest = pathname.startsWith(base) ? pathname.slice(base.length) : pathname === baseNoSlash ? '' : pathname
  rest = rest.replace(/^\/+|\/+$/g, '')
  if (rest === '' || rest === 'index.html') return ''
  if (rest === 'chill' || rest === 'vienna') return rest
  return 'notfound'
}

export const href = (r: Route) => `${BASE}${r}`

const listeners = new Set<() => void>()
const subscribe = (l: () => void) => {
  listeners.add(l)
  window.addEventListener('popstate', l)
  return () => {
    listeners.delete(l)
    window.removeEventListener('popstate', l)
  }
}

export function navigate(r: Route) {
  history.pushState(null, '', href(r))
  listeners.forEach((l) => l())
}

export function useRoute() {
  return useSyncExternalStore(subscribe, () => routeFromPath(location.pathname), () => '' as const)
}

/** onClick for <a href={href(r)}> that navigates in-app (keeps modifier-clicks working). */
export const linkTo = (r: Route) => (e: MouseEvent) => {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return
  e.preventDefault()
  navigate(r)
}
