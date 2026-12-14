import type { MarkdownPage } from '@blacksmithgu/datacore'
import type { DateTime } from 'luxon'
import { getFrontmatterValue, setPageFrontmatterValue } from './markdown'
import { getDoneRecency, getTodayDatetime } from './time'

export const STATUSES = [
  'backlog',
  'this-week',
  'ongoing',
  'in-review',
  'done',
] as const
export const STATUS_ORDER = [
  'backlog',
  'done',
  'in-review',
  'this-week',
  'ongoing',
] as const

// Discarded tasks are kept as notes but left out of every task flow
// except the project view, which lists them in their own section.
export const DISCARDED_STATUS = 'discarded'

export const isDiscarded = (task: MarkdownPage) =>
  getFrontmatterValue<string>(task, 'status') === DISCARDED_STATUS

export type WeekTag = `${number}-W${string}`
export type CarryoverTag = `carryover-${WeekTag}`

const weekRegex = /^\d{4}-W\d{2}$/

export const getWeekFromTags = (page: MarkdownPage): WeekTag | undefined => {
  // Week is a taf that looks like 2025-W03
  // We first want check if the page has tags
  const tags = getFrontmatterValue<string[]>(page, 'tags')
  if (!tags) return undefined

  // We need a regex that matches dddd-Wdd format
  const match = tags.find((tag) => tag.match(weekRegex))

  // If no match, return undefined
  if (!match) return undefined

  // If match, return an object {year: number, week: number }
  return match as WeekTag
}

export const getYearFromTag = (tag: WeekTag) => {
  return parseInt(tag.split('-W')[0], 10)
}

export const getWeekFromTag = (tag: WeekTag) => {
  return parseInt(tag.split('-W')[1], 10)
}

export const getFileNameFromTag = (tag: WeekTag) => {
  const year = getYearFromTag(tag)
  const week = getWeekFromTag(tag)
  return `${year} Week ${week}`
}

export const getTagFromFileName = (fileName: string): WeekTag => {
  // fileName is like 2025 Week 12.md
  // We need to extract the year and week
  const regex = /(\d{4}) Week (\d{1,2})/
  const match = fileName.match(regex)
  if (!match) {
    throw new Error(`Not a valid file name ${fileName}`)
  }
  const year = match[1]
  const week = match[2]
  return `${Number(year)}-W${week.padStart(2, '0')}`
}

export const getPathFromTag = (tag: WeekTag) => {
  const year = getYearFromTag(tag)
  return `Weeks/${year}/${getFileNameFromTag(tag)}.md`
}

export const isWeekTag = (tag: string): tag is WeekTag => {
  return weekRegex.test(tag)
}

export const isCarryoverTag = (tag: string): tag is CarryoverTag => {
  return (
    tag.startsWith('carryover-') && isWeekTag(tag.replace('carryover-', ''))
  )
}

export const getTaskWeekTagFromDate = (date: DateTime): WeekTag => {
  return `${date.year}-W${date.weekNumber.toString().padStart(2, '0')}`
}

export const getDateFromWeekTag = (tag: WeekTag): DateTime => {
  if (!isWeekTag(tag)) {
    throw new Error(`Not a week tag ${tag}`)
  }

  const year = parseInt(tag.split('-W')[0], 10)
  const week = parseInt(tag.split('-W')[1], 10)

  return getDateFromYearAndWeek(year, week)
}

export const getDateFromYearAndWeek = (
  weekYear: number,
  weekNumber: number
) => {
  let date = dc.luxon.DateTime.fromObject({
    weekYear,
    weekNumber,
  })

  if (date.year < weekYear) {
    date = date.set({ year: weekYear, month: 1, day: 1 })
  } else if (date.year > weekYear) {
    date = date.set({ year: weekYear, month: 12, day: 31 })
  }

  return date
}

export const getLastDayOfWeektag = (weekTag: WeekTag): DateTime => {
  const date = getDateFromWeekTag(weekTag)
  return date.endOf('week')
}

// Project management ops
export const removeFromWeek = (task: MarkdownPage) => {
  setPageFrontmatterValue(task, 'status', 'backlog')
  setPageFrontmatterValue(task, 'done', undefined)
  setPageFrontmatterValue(task, 'due', undefined)
  setPageFrontmatterValue(task, 'tags', (current) => {
    return (current as string[])?.filter((tag) => !isWeekTag(tag)) ?? []
  })
}

export const retagToWeek = (
  tags: string[] | undefined,
  weekTag: WeekTag
): string[] => {
  const cleanTags = (tags ?? []).map((tag) =>
    isWeekTag(tag) ? `carryover-${tag}` : tag
  )
  return [...cleanTags, weekTag]
}

const carryIntoWeek = (task: MarkdownPage, weekTag: WeekTag) => {
  const currentWeek = getWeekFromTags(task)
  if (!currentWeek || currentWeek >= weekTag) return

  setPageFrontmatterValue(task, 'due', getLastDayOfWeektag(weekTag))
  setPageFrontmatterValue(task, 'tags', (current) =>
    retagToWeek(current as string[] | undefined, weekTag)
  )
}

export const addToWeek = (task: MarkdownPage, weekTag: WeekTag) => {
  setPageFrontmatterValue(task, 'status', 'this-week')
  setPageFrontmatterValue(task, 'done', undefined)
  setPageFrontmatterValue(task, 'due', getLastDayOfWeektag(weekTag))
  setPageFrontmatterValue(task, 'tags', (current) =>
    retagToWeek(current as string[] | undefined, weekTag)
  )
}

export const moveToOngoing = (task: MarkdownPage, weekTag?: WeekTag) => {
  setPageFrontmatterValue(task, 'status', 'ongoing')
  setPageFrontmatterValue(task, 'done', undefined)
  if (weekTag) carryIntoWeek(task, weekTag)
}

// Keeps the done date a task already has (e.g. from in-review) and stamps
// today only when it is missing.
const stampDoneIfMissing = (task: MarkdownPage) =>
  setPageFrontmatterValue<DateTime | string>(
    task,
    'done',
    (current) => current ?? getTodayDatetime()
  )

export const moveToInReview = (task: MarkdownPage) => {
  setPageFrontmatterValue(task, 'status', 'in-review')
  stampDoneIfMissing(task)
}

export const moveToDone = (task: MarkdownPage) => {
  setPageFrontmatterValue(task, 'status', 'done')
  stampDoneIfMissing(task)
}

export const moveToDiscarded = (task: MarkdownPage) => {
  setPageFrontmatterValue(task, 'status', DISCARDED_STATUS)
  setPageFrontmatterValue(task, 'done', getTodayDatetime())
  setPageFrontmatterValue(task, 'due', undefined)
  setPageFrontmatterValue(task, 'tags', (current) => {
    return (current as string[])?.filter((tag) => !isWeekTag(tag)) ?? []
  })
}

const getDoneDate = (task: MarkdownPage): DateTime | undefined => {
  const done = getFrontmatterValue<DateTime | string>(task, 'done')
  if (!done) return undefined

  if (typeof done === 'string') {
    const parsed = dc.luxon.DateTime.fromISO(done, { zone: 'local' })
    return parsed.isValid ? parsed : undefined
  }

  return done.isValid ? done : undefined
}

export type DoneTaskGroup = {
  key: string
  label: string
  tasks: MarkdownPage[]
}

export const groupTasksByDoneRecency = (
  tasks: MarkdownPage[],
  now: DateTime = getTodayDatetime()
): DoneTaskGroup[] => {
  const sorted = [...tasks].sort((a, b) => {
    const aDone = getDoneDate(a)?.toMillis()
    const bDone = getDoneDate(b)?.toMillis()

    if (aDone == null && bDone == null) return a.$name.localeCompare(b.$name)
    if (aDone == null) return 1
    if (bDone == null) return -1
    if (aDone !== bDone) return bDone - aDone

    return a.$name.localeCompare(b.$name)
  })

  const groups: DoneTaskGroup[] = []

  for (const task of sorted) {
    const done = getDoneDate(task)
    const recency = done
      ? getDoneRecency(done, now)
      : { key: 'unknown', label: 'Sin fecha' }
    const current = groups[groups.length - 1]

    if (current?.key === recency.key) {
      current.tasks.push(task)
    } else {
      groups.push({
        key: recency.key,
        label: recency.label,
        tasks: [task],
      })
    }
  }

  return groups
}

export const taskSorter = (a: MarkdownPage, b: MarkdownPage) => {
  const aStatus = getFrontmatterValue<(typeof STATUS_ORDER)[number]>(
    a,
    'status'
  )
  const bStatus = getFrontmatterValue<(typeof STATUS_ORDER)[number]>(
    b,
    'status'
  )

  const aIndex = aStatus ? STATUS_ORDER.indexOf(aStatus) : -1
  const bIndex = bStatus ? STATUS_ORDER.indexOf(bStatus) : -1

  if (aIndex !== bIndex) {
    return bIndex - aIndex
  }

  return b.$mtime.toMillis() - a.$mtime.toMillis()
}

export const getTasksByMoment = (tasks: MarkdownPage[], reference: WeekTag) => {
  return tasks.reduce(
    (acc, task) => {
      if (isDiscarded(task)) {
        acc.discarded.push(task)
        return acc
      }

      const week = getWeekFromTags(task)
      const isDone = getFrontmatterValue(task, 'done')

      if (!week) {
        if (isDone) {
          acc.past.push(task)
        } else {
          acc.nonWeek.push(task)
        }

        return acc
      }

      if (week < reference) {
        if (isDone) {
          acc.past.push(task)
        } else {
          acc.carryOver.push(task)
        }
        return acc
      }

      if (week === reference) {
        acc.present.push(task)
        return acc
      }

      acc.future.push(task)
      return acc
    },
    {
      nonWeek: [] as MarkdownPage[],
      past: [] as MarkdownPage[],
      carryOver: [] as MarkdownPage[],
      present: [] as MarkdownPage[],
      future: [] as MarkdownPage[],
      discarded: [] as MarkdownPage[],
    }
  )
}
