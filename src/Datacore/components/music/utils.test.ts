import type { MarkdownPage } from '@blacksmithgu/datacore'
import { buildAlbumHierarchy } from './utils'

const album = (name: string, listening?: string) =>
  ({
    $path: name,
    $frontmatter: listening ? { listening: { value: listening } } : {},
  }) as unknown as MarkdownPage

describe('buildAlbumHierarchy', () => {
  const pending = album('pending')
  const may = album('may', '2026 May')

  it('groups the albums by year and month', () => {
    expect(buildAlbumHierarchy([pending, may], () => undefined)).toEqual({
      2026: { 4: [may] },
      unlisted: [pending],
    })
  })

  it('places the albums being saved where they are moving to', () => {
    expect(
      buildAlbumHierarchy([pending, may], (page) =>
        page === pending ? { Listening: '2025 June' } : { Listening: undefined }
      )
    ).toEqual({ 2025: { 5: [pending] }, unlisted: [may] })
  })
})
