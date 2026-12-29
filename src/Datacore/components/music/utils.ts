import type { MarkdownPage } from '@blacksmithgu/datacore'
import { getShownValue, type PendingValues } from '../../utils/pending'

export const ALBUMS_FOLDER = 'Music/Albums'

/** Properties of an album that the views write. */
export const LISTENING_KEY = 'Listening'
export const RATING_KEY = 'My rating'

export const sortByLastModified = (a: MarkdownPage, b: MarkdownPage) => {
  return (b.$mtime?.toMillis() ?? 0) - (a.$mtime?.toMillis() ?? 0)
}

export const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
]

export type YearString = `${number}`

export type YearsAndMonths = {
  [year: YearString]: {
    [month: number]: MarkdownPage[]
  }
  unlisted: MarkdownPage[]
}

/**
 * Albums by year and month of listening. Those being saved are already placed
 * in the month they are moving to.
 */
export const buildAlbumHierarchy = (
  albums: MarkdownPage[],
  getPendingUpdate: (album: MarkdownPage) => PendingValues | undefined
) => {
  return albums.reduce<YearsAndMonths>(
    (acc, album) => {
      const listening = getShownValue<string>(
        album,
        getPendingUpdate(album),
        LISTENING_KEY
      )

      if (!listening) {
        acc.unlisted.push(album)
        return acc
      }

      const year = listening.split(' ')[0] as YearString
      const monthStr = listening.split(' ')[1]
      const month = months.indexOf(monthStr)

      if (!acc[year]) {
        acc[year] = {}
      }

      if (!acc[year][month]) {
        acc[year][month] = []
      }

      acc[year][month].push(album)

      return acc
    },
    {
      unlisted: [],
    }
  )
}

export type Song = {
  page: MarkdownPage
  artist: string
  albumName: string
  listening: string
  songTitle: string
  songComment: string
  month: string
  albumUrl: string
  albumPath: string
  albumImage: string
}
