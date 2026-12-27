import type { MarkdownListItem } from '@blacksmithgu/datacore'
import type { DateTime } from 'luxon'
import {
  cleanLogText,
  getPrevValue,
  getValueFromLogText,
} from '../../utils/logs'
import { YearGrid } from './grid'

export const YearGraph = ({
  logs,
  refDate,
}: {
  logs: MarkdownListItem[]
  refDate: DateTime
}) => {
  const logsProgress = dc.useMemo(() => {
    return logs.map((l, index) => {
      const value = getValueFromLogText(cleanLogText(l.$text ?? ''))
      const prevValue = getPrevValue(logs, index)

      return value !== undefined ? (value ?? 0) - (prevValue ?? 0) : 0
    })
  }, [logs])

  // A day can have several logs: the graph shows one cell per day, with the
  // progress of all its logs added up and their texts in the order logged.
  const days = dc.useMemo(() => {
    const byFile = new Map<string, { progress: number; texts: string[] }>()

    logs.forEach((l, index) => {
      const day = byFile.get(l.$file) ?? { progress: 0, texts: [] }
      day.progress += logsProgress[index]
      day.texts.unshift(cleanLogText(l.$text ?? ''))
      byFile.set(l.$file, day)
    })

    return [...byFile].map(([filePath, day]) => ({ filePath, ...day }))
  }, [logs, logsProgress])

  const maxLogsProgress = dc.useMemo(() => {
    return Math.max(...days.map((day) => day.progress))
  }, [days])

  return (
    <YearGrid
      refDate={refDate}
      days={days.map(({ filePath, progress, texts }) => {
        const text = texts.join(' · ')

        return {
          path: filePath,
          label: progress > 0 ? `+${progress} (${text})` : text,
          opacity:
            maxLogsProgress > 0 ? (progress / maxLogsProgress) * 0.5 + 0.5 : 1,
        }
      })}
    />
  )
}
