import { getNotePath, getNoteValues, parseFieldValue } from './create-note'

describe('parseFieldValue', () => {
  it('trims text and treats blanks as empty', () => {
    expect(parseFieldValue('text', '  hello ')).toBe('hello')
    expect(parseFieldValue(undefined, '   ')).toBeUndefined()
  })

  it('saves numbers as numbers, zero included', () => {
    expect(parseFieldValue('number', '12.5')).toBe(12.5)
    expect(parseFieldValue('number', '0')).toBe(0)
    expect(parseFieldValue('number', 'abc')).toBeUndefined()
  })

  it('splits lists by commas and drops the empty items', () => {
    expect(parseFieldValue('list', 'dev, personal,, ')).toEqual([
      'dev',
      'personal',
    ])
    expect(parseFieldValue('list', ' , ')).toBeUndefined()
  })

  it('keeps dates as typed', () => {
    expect(parseFieldValue('date', '2026-12-26')).toBe('2026-12-26')
  })
})

describe('getNoteValues', () => {
  it('leaves out the empty fields', () => {
    const raw: Record<string, string> = { due: '', tags: 'a, b', target: '3' }

    expect(
      getNoteValues(
        [
          { key: 'due', type: 'date' },
          { key: 'tags', type: 'list' },
          { key: 'target', type: 'number' },
        ],
        (key) => raw[key]
      )
    ).toEqual({ tags: ['a', 'b'], target: 3 })
  })
})

describe('getNotePath', () => {
  it('removes what cannot go in a file name', () => {
    expect(getNotePath('Projects', 'Papacore: forms')).toBe(
      'Projects/Papacore forms.md'
    )
  })

  it('has no path when nothing usable remains', () => {
    expect(getNotePath('Projects', '::')).toBeUndefined()
  })
})
