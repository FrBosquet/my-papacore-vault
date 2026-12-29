import type { MarkdownPage } from '@blacksmithgu/datacore'
import { DateTime } from 'luxon'
import { cleanTitle, getAddedDate, parseWebUrl } from './read-later'

describe('parseWebUrl', () => {
  it('accepts web addresses, with spaces around', () => {
    expect(parseWebUrl(' https://fontsource.org/ ')).toBe(
      'https://fontsource.org/'
    )
  })

  it('rejects anything else', () => {
    expect(parseWebUrl('')).toBeUndefined()
    expect(parseWebUrl('fontsource')).toBeUndefined()
    expect(parseWebUrl('javascript:alert(1)')).toBeUndefined()
  })
})

describe('cleanTitle', () => {
  it('collapses spaces and line breaks', () => {
    expect(cleanTitle('\n  Six weeks\n of  tiers ')).toBe('Six weeks of tiers')
  })

  it('cuts long titles at a word, without trailing punctuation', () => {
    expect(cleanTitle(`${'a'.repeat(90)}, ${'b'.repeat(40)}`)).toBe(
      'a'.repeat(90)
    )
    expect(cleanTitle('a'.repeat(150))).toBe('a'.repeat(100))
  })

  it('keeps a title of exactly the maximum length', () => {
    const title = `${'a'.repeat(95)} bbbb`
    expect(cleanTitle(title)).toBe(title)
  })
})

describe('getAddedDate', () => {
  const ctime = DateTime.fromISO('2026-01-01')
  const page = (created: unknown) =>
    ({
      $ctime: ctime,
      $frontmatter: { created: { value: created } },
    }) as unknown as MarkdownPage

  it('reads dates with a time, which Datacore leaves as text', () => {
    expect(getAddedDate(page('2026-07-27 09:27')).toISODate()).toBe(
      '2026-07-27'
    )
  })

  it('keeps the dates that Datacore already parsed', () => {
    const date = DateTime.fromISO('2026-11-03')
    expect(getAddedDate(page(date))).toBe(date)
  })

  it('falls back to the creation of the file', () => {
    expect(getAddedDate(page(undefined))).toBe(ctime)
    expect(getAddedDate(page('soon'))).toBe(ctime)
  })
})
