import { getGameState, parseOptionalNumber } from './games'

describe('games utils', () => {
  it('derives the state from the dates and the bought flag', () => {
    expect(getGameState({})).toBe('backlog')
    expect(getGameState({ bought: false, start: null, end: '' })).toBe(
      'backlog'
    )
    expect(getGameState({ bought: true })).toBe('bought')
    expect(getGameState({ bought: true, start: '2026-01-01' })).toBe('playing')
    expect(getGameState({ end: '2026-01-01' })).toBe('finished')
  })

  it('parses optional numbers', () => {
    expect(parseOptionalNumber('')).toBeUndefined()
    expect(parseOptionalNumber(null)).toBeUndefined()
    expect(parseOptionalNumber('abc')).toBeUndefined()
    expect(parseOptionalNumber('0')).toBe(0)
    expect(parseOptionalNumber('20,7')).toBe(20.7)
    expect(parseOptionalNumber('9.3')).toBe(9.3)
  })
})
