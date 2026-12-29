import type { MarkdownPage } from '@blacksmithgu/datacore'
import type { DateTime } from 'luxon'
import { getFrontmatterValue } from './markdown'

export const READ_LATER_FOLDER = 'Readlist'

/** Titles become file names, and some sites put a whole paragraph in them. */
const MAX_TITLE_LENGTH = 100

/** The web address in `text`, or undefined if it is not one. */
export const parseWebUrl = (text: string): string | undefined => {
  try {
    const url = new URL(text.trim())
    return /^https?:$/.test(url.protocol) ? url.href : undefined
  } catch {
    return undefined
  }
}

/** Collapses the spaces of a title and cuts it at a word when it is too long. */
export const cleanTitle = (title: string): string => {
  const text = title.replace(/\s+/g, ' ').trim()
  if (text.length <= MAX_TITLE_LENGTH) return text

  const cut = text.slice(0, MAX_TITLE_LENGTH + 1)
  const lastSpace = cut.lastIndexOf(' ')
  return cut
    .slice(0, lastSpace > 0 ? lastSpace : MAX_TITLE_LENGTH)
    .replace(/[\s,;:.·|–—-]+$/, '')
}

const getHtmlTitle = (html: string): string | undefined => {
  const page = new DOMParser().parseFromString(html, 'text/html')
  const meta = page.querySelector(
    'meta[property="og:title"], meta[name="twitter:title"]'
  )
  return meta?.getAttribute('content') || page.title || undefined
}

/**
 * The title a web page declares in its metadata, or undefined if it has none.
 * requestUrl skips CORS and works the same on desktop and on phones.
 */
export const fetchPageTitle = async (
  url: string
): Promise<string | undefined> => {
  const response = await requestUrl({ url })
  const title = cleanTitle(getHtmlTitle(response.text) ?? '')
  // Posts on X only have an "X" for a title
  return title.length > 1 ? title : undefined
}

/**
 * When the article was added. `created` is a text when it has a time after a
 * space, since Datacore only reads ISO dates.
 */
export const getAddedDate = (page: MarkdownPage): DateTime => {
  const created = getFrontmatterValue<string | DateTime>(page, 'created')
  const date =
    typeof created === 'string'
      ? dc.luxon.DateTime.fromSQL(created.trim())
      : created

  return date?.isValid ? date : page.$ctime
}
