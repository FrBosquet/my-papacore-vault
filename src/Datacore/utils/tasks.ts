import type { MarkdownPage } from '@blacksmithgu/datacore'
import type { DateTime } from 'luxon'
import {
  type FrontmatterChanges,
  getFrontmatterValue,
  setPageFrontmatterValues,
} from './markdown'
import { type PendingNote, type PendingValues, trackUpdate } from './pending'
import { getDoneRecency, getTodayDatetime } from './time'

export const TASKS_FOLDER = 'Kanban/Tasks'

/**
 * For the queries of task views. Datacore waits 500 ms by default to group the
 * changes of the index, which is noticeable when the change is your own.
 */
export const TASK_QUERY_SETTINGS = { debounce: 100 }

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

// What kind of work a task is, stored in the `type` property.
export const TASK_TYPES = ['bug', 'improvement', 'feature', 'chore'] as const
export type TaskType = (typeof TASK_TYPES)[number]

// Rough hours a task should take, stored in the `complexity` property.
export const TASK_COMPLEXITIES = [0.5, 1, 2, 3, 5, 8, 13] as const
export type TaskComplexity = (typeof TASK_COMPLEXITIES)[number]

export const isTaskType = (value: unknown): value is TaskType =>
  TASK_TYPES.includes(value as TaskType)

export const isTaskComplexity = (value: unknown): value is TaskComplexity =>
  TASK_COMPLEXITIES.includes(value as TaskComplexity)

export const getTaskType = (task: MarkdownPage): TaskType | undefined => {
  const value = getFrontmatterValue<string>(task, 'type')
  return isTaskType(value) ? value : undefined
}

export const getTaskComplexity = (
  task: MarkdownPage
): TaskComplexity | undefined => {
  const raw = getFrontmatterValue<number | string>(task, 'complexity')
  const value = typeof raw === 'string' ? Number(raw) : raw
  return isTaskComplexity(value) ? value : undefined
}

export type ComplexitySummary = {
  /** Hours of every estimated task */
  total: number
  /** Hours of the tasks in review or done */
  completed: number
  /** Hours per type; `none` holds estimated tasks without a type */
  byType: Record<TaskType | 'none', number>
  /** Tasks without a complexity, left out of every sum */
  unestimated: number
}

const isCompleted = (task: MarkdownPage) => {
  const status = getFrontmatterValue<string>(task, 'status')
  return status === 'in-review' || status === 'done'
}

export const summarizeComplexity = (
  tasks: MarkdownPage[]
): ComplexitySummary => {
  const summary: ComplexitySummary = {
    total: 0,
    completed: 0,
    byType: { bug: 0, improvement: 0, feature: 0, chore: 0, none: 0 },
    unestimated: 0,
  }

  for (const task of tasks) {
    if (isDiscarded(task)) continue

    const complexity = getTaskComplexity(task)
    if (complexity == null) {
      summary.unestimated += 1
      continue
    }

    summary.total += complexity
    summary.byType[getTaskType(task) ?? 'none'] += complexity
    if (isCompleted(task)) summary.completed += complexity
  }

  return summary
}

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

/** Uses the ISO week year: 2027-01-01 belongs to 2026-W53. */
export const getTaskWeekTagFromDate = (date: DateTime): WeekTag => {
  return `${date.weekYear}-W${date.weekNumber.toString().padStart(2, '0')}`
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

/**
 * The week tag `offset` weeks away from `tag` (-1 previous, 1 next).
 * Counts from the first ISO week of the year, so it crosses years correctly.
 */
export const getWeekTagWithOffset = (tag: WeekTag, offset: number): WeekTag => {
  const date = dc.luxon.DateTime.fromObject({
    weekYear: getYearFromTag(tag),
    weekNumber: 1,
  }).plus({ weeks: getWeekFromTag(tag) - 1 + offset })

  return getTaskWeekTagFromDate(date)
}

export const getLastDayOfWeektag = (weekTag: WeekTag): DateTime => {
  const date = getDateFromWeekTag(weekTag)
  return date.endOf('week')
}

// Project management ops
/**
 * Turns week tags into carryover tags: the task was tried in that week and
 * left it unfinished. Skips carryovers the task already has.
 */
export const unassignWeekTags = (tags: string[] | undefined): string[] => {
  const result: string[] = []
  for (const tag of tags ?? []) {
    const next = isWeekTag(tag) ? `carryover-${tag}` : tag
    if (!result.includes(next)) result.push(next)
  }
  return result
}

/**
 * Writes the changes of a task at once, showing them as pending until Datacore
 * has indexed them.
 */
export const updateTask = (task: MarkdownPage, changes: FrontmatterChanges) => {
  const values: PendingValues = {}
  for (const [key, value] of Object.entries(changes)) {
    values[key] =
      typeof value === 'function'
        ? value(getFrontmatterValue(task, key))
        : value
  }

  return trackUpdate(task.$path, values, () =>
    setPageFrontmatterValues(task, changes)
  )
}

export const removeFromWeek = (task: MarkdownPage) =>
  updateTask(task, {
    status: 'backlog',
    done: undefined,
    due: undefined,
    tags: (current) => unassignWeekTags(current as string[] | undefined),
  })

export const retagToWeek = (
  tags: string[] | undefined,
  weekTag: WeekTag
): string[] => {
  const cleanTags = (tags ?? []).map((tag) =>
    isWeekTag(tag) ? `carryover-${tag}` : tag
  )
  return [...cleanTags, weekTag]
}

const assignToWeek = (weekTag: WeekTag): FrontmatterChanges => ({
  due: getLastDayOfWeektag(weekTag),
  tags: (current) => retagToWeek(current as string[] | undefined, weekTag),
})

/** Only for tasks left in an earlier week: the rest keep the one they have. */
const carryIntoWeek = (
  task: MarkdownPage,
  weekTag: WeekTag
): FrontmatterChanges => {
  const currentWeek = getWeekFromTags(task)
  if (!currentWeek || currentWeek >= weekTag) return {}

  return assignToWeek(weekTag)
}

export const addToWeek = (task: MarkdownPage, weekTag: WeekTag) =>
  updateTask(task, {
    status: 'this-week',
    done: undefined,
    ...assignToWeek(weekTag),
  })

export const moveToOngoing = (task: MarkdownPage, weekTag?: WeekTag) =>
  updateTask(task, {
    status: 'ongoing',
    done: undefined,
    ...(weekTag ? carryIntoWeek(task, weekTag) : {}),
  })

// Keeps the done date a task already has (e.g. from in-review) and stamps
// today only when it is missing.
const stampDoneIfMissing: FrontmatterChanges[string] = (current) =>
  current ?? getTodayDatetime()

export const moveToInReview = (task: MarkdownPage) =>
  updateTask(task, { status: 'in-review', done: stampDoneIfMissing })

export const moveToDone = (task: MarkdownPage) =>
  updateTask(task, { status: 'done', done: stampDoneIfMissing })

export const moveToDiscarded = (task: MarkdownPage) =>
  updateTask(task, {
    status: DISCARDED_STATUS,
    done: getTodayDatetime(),
    due: undefined,
    tags: (current) =>
      ((current as string[]) ?? []).filter((tag) => !isWeekTag(tag)),
  })

const isStatus = (value: unknown): value is (typeof STATUSES)[number] =>
  STATUSES.includes(value as (typeof STATUSES)[number])

/**
 * The status a task being saved is moving to, or undefined when it should stay
 * where it is: it is not changing, or it is about to leave the board. With a
 * `weekTag` the board only has the tasks of that week.
 */
export const getPendingStatus = (
  task: MarkdownPage,
  pending: PendingValues | undefined,
  weekTag?: WeekTag
) => {
  if (!pending || !isStatus(pending.status)) return undefined

  if (weekTag) {
    const tags = (
      'tags' in pending
        ? pending.tags
        : getFrontmatterValue<string[]>(task, 'tags')
    ) as string[] | undefined
    if (!tags?.includes(weekTag)) return undefined
  }

  return pending.status
}

/** What is known about a task that is being created, kept as PendingNote. */
export type NewTaskValues = {
  status: (typeof STATUSES)[number]
  weekTag?: WeekTag
  parentPath?: string
}

export const getNewTaskValues = (note: PendingNote) =>
  note.values as NewTaskValues

/** Same groups as getTasksByMoment, for tasks that are being created. */
export const getPendingTasksByMoment = (
  notes: PendingNote[],
  reference: WeekTag
) => {
  const groups = {
    nonWeek: [] as PendingNote[],
    carryOver: [] as PendingNote[],
    present: [] as PendingNote[],
    future: [] as PendingNote[],
  }

  for (const note of notes) {
    const { weekTag } = getNewTaskValues(note)
    if (!weekTag) groups.nonWeek.push(note)
    else if (weekTag < reference) groups.carryOver.push(note)
    else if (weekTag === reference) groups.present.push(note)
    else groups.future.push(note)
  }

  return groups
}

const JUST_CREATED_MS = 15_000

/** For the entrance of the tasks that take the place of a skeleton. */
export const isJustCreated = (task: MarkdownPage) =>
  Date.now() - task.$ctime.toMillis() < JUST_CREATED_MS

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

export type WeekLoad = {
  tag: WeekTag
  /** Hours of the week's tasks in review or done */
  completed: number
  /** Hours of the week's tasks still open */
  pending: number
  /** Hours of tasks that left this week for a later one */
  carriedOver: number
  /** Tasks of the week without a complexity, left out of the sums */
  unestimated: number
}

/** Hours completed, pending and carried over in each of the given weeks. */
export const summarizeWeeks = (
  tasks: MarkdownPage[],
  weekTags: WeekTag[]
): WeekLoad[] => {
  const loads = new Map<string, WeekLoad>(
    weekTags.map((tag) => [
      tag,
      { tag, completed: 0, pending: 0, carriedOver: 0, unestimated: 0 },
    ])
  )

  for (const task of tasks) {
    if (isDiscarded(task)) continue

    const tags = getFrontmatterValue<string[]>(task, 'tags') ?? []
    const complexity = getTaskComplexity(task)
    const completed = isCompleted(task)

    for (const tag of tags) {
      if (isWeekTag(tag)) {
        const load = loads.get(tag)
        if (!load) continue

        if (complexity == null) load.unestimated += 1
        else if (completed) load.completed += complexity
        else load.pending += complexity
      } else if (isCarryoverTag(tag)) {
        const week = tag.replace('carryover-', '')
        const load = loads.get(week)
        // Re-adding a task to the same week leaves both tags: it never left
        if (!load || tags.includes(week)) continue

        if (complexity == null) load.unestimated += 1
        else load.carriedOver += complexity
      }
    }
  }

  return weekTags.map((tag) => loads.get(tag) as WeekLoad)
}

/** The `count` week tags that end in the week of `date`, oldest first. */
export const getLastWeekTags = (date: DateTime, count: number): WeekTag[] =>
  Array.from({ length: count }, (_, index) =>
    getTaskWeekTagFromDate(date.minus({ weeks: count - 1 - index }))
  )
