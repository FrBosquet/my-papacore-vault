import type { MarkdownListItem } from '@blacksmithgu/datacore'
import type { DateTime } from 'luxon'
import { getDailyNoteDatetime } from './files'
import { getTodayDatetime } from './time'

export const capitalizeFirstLetter = (text: string): string => {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

/** Markdown link pattern: [text](url) - captures url in group 1 */
const MARKDOWN_LINK_RE = /^\[[^\]]*\]\(([^)]*)\)/
const BRACKET_LINK_RE = /^\[\[([^\]]+)\]\]/

/**
 * Strips leading Obsidian wiki-links `[[...]]` and Markdown links `[text](url)`
 * from the start of the string and returns the remaining text trimmed.
 */
export const cleanLogText = (text: string, targetPath?: string): string => {
  const result = text.trimStart()
  const isBracketLink = BRACKET_LINK_RE.test(result)
  const match = result.match(BRACKET_LINK_RE) ?? result.match(MARKDOWN_LINK_RE)

  if (match) {
    const trimmedText = result.slice(match[0].length).trimStart()
    const matchedPath = isBracketLink ? match[1].split('|')[0] : match[1]

    if (matchedPath === targetPath) {
      return capitalizeFirstLetter(trimmedText)
    }

    return cleanLogText(trimmedText, targetPath)
  }

  return capitalizeFirstLetter(result)
}

export const getValueFromLogText = (text?: string) => {
  if (!text) return undefined
  // value is a number that appears at the very beginning of the text
  const value = text.match(/^\d+/)?.[0]
  return value ? parseInt(value, 10) : undefined
}

export const getPrevValue = (logs: MarkdownListItem[], index: number) => {
  return index < logs.length
    ? getValueFromLogText(cleanLogText(logs[index + 1]?.$text ?? ''))
    : 0
}

/**
 * Sorts logs from newest to oldest: by daily note, and within the same day by
 * line, since a later line was logged later.
 */
export const sortLogsNewestFirst = (logs: MarkdownListItem[]) =>
  [...logs].sort((a, b) => b.$file.localeCompare(a.$file) || b.$line - a.$line)

type StreakType = 'never' | 'hiatus' | 'streak'
type Streak = {
  days: number
  type: StreakType
  count: number
  logs: MarkdownListItem[]
  lastLog: MarkdownListItem | undefined
}

/**
 * Calculates the streak of logs for a given reference date.
 * Mostly used for challenges
 *
 * @param logs - The logs to calculate the streak for.
 * @param referenceDate - The reference date to calculate the streak for.
 */
export const calculateStreak = (
  logs: MarkdownListItem[],
  referenceDate: DateTime
): Streak => {
  const count = logs.length

  if (count === 0) {
    return { days: 0, type: 'never', count, logs, lastLog: undefined }
  }

  const isoReferenceDate = referenceDate.toISODate() as string

  const sortedLogs = sortLogsNewestFirst(
    logs.filter(
      (log) =>
        log.$file
          .replace('.md', '')
          .replace('Journal/', '')
          .localeCompare(isoReferenceDate) <= 0
    )
  )
  // A day can have several logs: the streak counts days, not logs.
  const days = [...new Set(sortedLogs.map((log) => log.$file))]
  const dates = days.map((file) => getDailyNoteDatetime(file))

  const lastLog = sortedLogs[0]
  const daysSinceLastLog = Math.round(referenceDate.diff(dates[0]).as('days'))

  if (daysSinceLastLog > 1) {
    return {
      count,
      type: 'hiatus',
      days: daysSinceLastLog,
      logs: sortedLogs,
      lastLog,
    }
  }

  for (let i = 1; i < dates.length; i++) {
    const prev = dates[i - 1]
    const current = dates[i]
    const diff = Math.round(prev.diff(current).as('days'))

    if (diff !== 1) {
      return { days: i, type: 'streak', count, logs: sortedLogs, lastLog }
    }
  }

  return {
    count,
    days: dates.length,
    type: 'streak',
    logs: sortedLogs,
    lastLog,
  }
}

export type ProgressFn = 'days' | 'count' | 'value'

export const getProgress = ({
  logs,
  log = logs[0],
  target = '',
  progressFn,
}: {
  target: string
  progressFn: ProgressFn
  log?: MarkdownListItem
  logs: MarkdownListItem[]
}) => {
  const index = logs.indexOf(log)
  const [rawTargetValue, ...rawTargetUnits] = target?.split(' ') ?? []
  const targetValue = rawTargetValue ? parseInt(rawTargetValue, 10) : 0
  const targetUnits = rawTargetUnits.join(' ')

  const prevValue = getProgressValue(logs, index + 1, progressFn)
  const value = getProgressValue(logs, index, progressFn)
  const delta = value - prevValue
  const progressStr = `${value} / ${targetValue} ${targetUnits}`
  const progress = value / targetValue

  return {
    value,
    progressStr,
    progress,
    targetValue,
    targetUnits,
    delta,
    prevValue,
  }
}

const getProgressValue = (
  logs: MarkdownListItem[],
  index: number,
  progressFn: ProgressFn
) => {
  if (index < 0 || index >= logs.length) return 0

  const log = logs[index]
  const text = log.$text ?? ''
  const cleanedText = cleanLogText(text ?? '')

  if (progressFn === 'days') {
    const today = getTodayDatetime()
    const firstLog = logs[0]
    const firstDayDatetime = getDailyNoteDatetime(firstLog.$file)
    const daysSinceStart = today.diff(firstDayDatetime).days
    return daysSinceStart
  }

  if (progressFn === 'count') {
    return logs.length - index
  }

  if (progressFn === 'value') {
    const parsed = getValueFromLogText(cleanedText)
    if (parsed !== undefined) return parsed
    return getProgressValue(logs, index + 1, progressFn)
  }

  throw new Error(`Invalid progress function: ${progressFn}`)
}
