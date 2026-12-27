import type { MarkdownPage } from '@blacksmithgu/datacore'
import type { DateTime } from 'luxon'
import { getDailyNoteDatetime } from './files'
import { fromStringToDatetime } from './time'

/** Every habit note. The hub lives in the same folder, but it is not a habit. */
export const HABITS_QUERY = `@page and path("Habits") and $name != "Hub"`

const CATEGORIES_ORDER = ['trabajo', 'mañana', 'tarde', 'noche']

export const DEFAULT_CATEGORY = 'default'

const CATEGORY_LABELS: Record<string, string> = {
  digital_life: 'vida digital',
  health: 'salud',
  morning: 'mañana',
  night: 'noche',
  work: 'trabajo',
}

/** Name to show for a category, whose stored value may be in English */
export const getCategoryLabel = (category: string) =>
  CATEGORY_LABELS[category] ?? category.replace(/_/g, ' ')

export type Habit = {
  /** Name of the note, and property of the daily notes that stores the habit */
  key: string
  path: string
  label: string
  icon?: string
  category: string
  paused: boolean
  /** Days of the week without it, from 1 (Monday) to 7 */
  skipon: number[]
}

export const toHabit = (page: MarkdownPage): Habit => {
  const skipon = page.value('skipon')

  return {
    key: page.$name,
    path: page.$path,
    label: (page.value('label') as string | undefined) ?? page.$name,
    icon: (page.value('icon') as string | undefined) ?? undefined,
    category:
      (page.value('category') as string | undefined) ?? DEFAULT_CATEGORY,
    paused: page.value('paused') === true,
    // A single day can be stored as a number instead of a text
    skipon: skipon != null ? String(skipon).split(',').map(Number) : [],
  }
}

export const groupByCategory = (habits: Habit[]): [string, Habit[]][] => {
  const groups = new Map<string, Habit[]>()

  for (const habit of habits) {
    const group = groups.get(habit.category) ?? []
    group.push(habit)
    groups.set(habit.category, group)
  }

  return [...groups].sort(([a], [b]) => {
    const aIndex = CATEGORIES_ORDER.indexOf(a)
    const bIndex = CATEGORIES_ORDER.indexOf(b)

    return aIndex === bIndex ? a.localeCompare(b) : aIndex - bIndex
  })
}

export type Streak = {
  days: number
  type: 'streak' | 'hiatus' | 'never'
}

export const calculateStreak = (
  notes: MarkdownPage[],
  referenceDate: DateTime
): Streak => {
  const isoReferenceDate = referenceDate.toISODate() as string
  // clone the notes array to avoid mutating the original array
  const dates = [...notes]
    // sort by date descending
    .sort((a, b) => b.$path.localeCompare(a.$path))
    // filter out notes that are after the reference date
    .filter(
      (note) =>
        note.$path
          .replace('.md', '')
          .replace('Journal/', '')
          .localeCompare(isoReferenceDate) <= 0
    )
    .map((note) => getDailyNoteDatetime(note.$path))

  if (dates.length === 0) {
    return { days: 0, type: 'never' }
  }

  const daysSinceFirstNote = Math.round(referenceDate.diff(dates[0]).as('days'))

  if (referenceDate.diff(dates[0]).as('days') > 0) {
    return {
      days: daysSinceFirstNote,
      type: 'hiatus',
    }
  }

  if (dates.length === 1) {
    return { days: 1, type: 'streak' }
  }

  for (let i = 1; i < dates.length; i++) {
    const prev = dates[i - 1]
    const current = dates[i]
    // In calendar days: the days when the clock changes do not last 24 hours
    const diff = prev.diff(current, 'days').days

    if (diff !== 1) {
      return { days: i, type: 'streak' }
    }
  }

  return { days: dates.length, type: 'streak' }
}

const RATE_DAYS = 30

export type HabitStats = {
  streak: Streak
  /** Longest run of consecutive days */
  bestStreak: number
  /** Days done since the first one */
  total: number
  lastDone?: DateTime
  /**
   * From 0 to 1: days done out of the last 30, the reference date included.
   * The days of the week in `skipon` do not count.
   */
  rate: number
}

/** The daily notes, among `notes`, of the days when the habit was done. */
export const getDoneNotes = (key: string, notes: MarkdownPage[]) =>
  notes.filter((note) => note.value(key) === true)

/** `notes` are the daily notes to look for the habit in, done or not. */
export const getHabitStats = (
  habit: Pick<Habit, 'key' | 'skipon'>,
  notes: MarkdownPage[],
  referenceDate: DateTime
): HabitStats => {
  const doneNotes = getDoneNotes(habit.key, notes)
  const doneDays = new Set(doneNotes.map((note) => note.$name))
  const dates = [...doneDays].sort().map(fromStringToDatetime)

  let bestStreak = 0
  let run = 0
  dates.forEach((date, i) => {
    const isConsecutive = i > 0 && date.diff(dates[i - 1], 'days').days === 1
    run = isConsecutive ? run + 1 : 1
    bestStreak = Math.max(bestStreak, run)
  })

  const rateDays = Array.from({ length: RATE_DAYS }, (_, days) =>
    referenceDate.minus({ days })
  ).filter((date) => !habit.skipon.includes(date.weekday))
  const rateDone = rateDays.filter((date) =>
    doneDays.has(date.toISODate() as string)
  )

  return {
    streak: calculateStreak(doneNotes, referenceDate),
    bestStreak,
    total: doneDays.size,
    lastDone: dates[dates.length - 1],
    rate: rateDays.length > 0 ? rateDone.length / rateDays.length : 0,
  }
}
