import type { MarkdownPage } from '@blacksmithgu/datacore'
import { useEffect, useState } from 'preact/hooks'
import {
  forgetIndexedNotes,
  getPendingNotes,
  getPendingUpdate,
  type PendingNote,
  subscribeToPending,
} from '../utils/pending'

/** Renders again when a pending write changes: any, or just those of `path`. */
const usePendingRefresh = (path?: string) => {
  const [, setRevision] = useState(0)

  useEffect(
    () =>
      subscribeToPending((changedPath) => {
        if (path === undefined || path === changedPath) {
          setRevision((revision) => revision + 1)
        }
      }),
    [path]
  )
}

/** The values of `page` still being saved, or undefined if there are none. */
export const usePendingUpdate = (page: MarkdownPage) => {
  usePendingRefresh(page.$path)
  return getPendingUpdate(page)
}

/** Like usePendingUpdate, for views that need to ask about several pages. */
export const usePendingUpdates = () => {
  usePendingRefresh()
  return getPendingUpdate
}

/**
 * Notes being created in `folder` that `pages` does not have yet, to show a
 * skeleton in their place.
 */
export const usePendingNotes = (
  folder: string,
  pages: MarkdownPage[]
): PendingNote[] => {
  usePendingRefresh()

  useEffect(() => {
    forgetIndexedNotes(pages)
  })

  return getPendingNotes(folder, pages)
}
