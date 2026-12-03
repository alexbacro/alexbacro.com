import { describe, expect, it } from 'vitest'
import { routeFromPath } from '../lib/router'

describe('routeFromPath', () => {
  it('maps paths under /chess/', () => {
    expect(routeFromPath('/chess/', '/chess/')).toBe('')
    expect(routeFromPath('/chess', '/chess/')).toBe('')
    expect(routeFromPath('/chess/chill', '/chess/')).toBe('chill')
    expect(routeFromPath('/chess/vienna/', '/chess/')).toBe('vienna')
    expect(routeFromPath('/chess/nope', '/chess/')).toBe('notfound')
  })
})
