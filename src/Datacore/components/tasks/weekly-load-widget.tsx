import type { MarkdownPage } from '@blacksmithgu/datacore'
import { classMerge } from '../../utils/classMerge'
import {
  getLastWeekTags,
  getPathFromTag,
  getWeekFromTag,
  summarizeWeeks,
  type WeekLoad,
} from '../../utils/tasks'
import { getTodayDatetime } from '../../utils/time'
import { Card } from '../shared/card'
import { Link } from '../shared/link'
import { AddWeekModal } from './add-week-modal'

const WEEKS = 8

const formatHours = (hours: number) => `${Math.round(hours * 10) / 10}h`

const SEGMENTS = [
  { key: 'carriedOver', label: 'Carryover', className: 'bg-red-500' },
  { key: 'pending', label: 'Pendiente', className: 'bg-primary-600' },
  { key: 'completed', label: 'Completado', className: 'bg-green-500' },
] as const

const getPlanned = (load: WeekLoad) =>
  load.completed + load.pending + load.carriedOver

const WeekColumn = ({
  load,
  maxHours,
  isCurrent,
}: {
  load: WeekLoad
  maxHours: number
  isCurrent: boolean
}) => {
  const planned = getPlanned(load)
  const tooltip = [
    `${load.tag}`,
    ...SEGMENTS.map(
      (segment) => `${segment.label}: ${formatHours(load[segment.key])}`
    ),
    load.unestimated > 0 ? `${load.unestimated} sin estimar` : undefined,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <Link
      variant="plain"
      path={getPathFromTag(load.tag)}
      createIfNotExists
      template="week"
      tooltip={tooltip}
      className="flex flex-1 min-w-0 flex-col items-center gap-1"
    >
      <span className="text-[0.65rem] font-semibold text-primary-300">
        {planned > 0 ? formatHours(load.completed) : '–'}
      </span>
      <span className="flex h-24 w-full max-w-8 flex-col justify-end">
        <span
          className="flex w-full flex-col overflow-hidden rounded-sm"
          style={{
            height: `${maxHours > 0 ? (planned / maxHours) * 100 : 0}%`,
          }}
        >
          {SEGMENTS.map((segment) => (
            <span
              key={segment.key}
              className={segment.className}
              style={{
                height: `${planned > 0 ? (load[segment.key] / planned) * 100 : 0}%`,
              }}
            />
          ))}
        </span>
      </span>
      <span
        className={classMerge(
          'text-[0.65rem] font-semibold',
          isCurrent ? 'text-accent' : 'text-primary-400'
        )}
      >
        W{getWeekFromTag(load.tag).toString().padStart(2, '0')}
      </span>
    </Link>
  )
}

/**
 * Hours completed, pending and carried over in each of the last weeks,
 * ending with the current one.
 */
export const WeeklyLoadWidget = () => {
  const today = getTodayDatetime()
  const weekTags = getLastWeekTags(today, WEEKS)

  const tasks = dc.useQuery<MarkdownPage>(`
    @page
    AND path("Kanban/Tasks")
  `)

  const loads = summarizeWeeks(tasks, weekTags)
  const current = loads[loads.length - 1]
  const previous = loads.slice(0, -1)
  const average =
    previous.reduce((sum, load) => sum + load.completed, 0) / previous.length
  const maxHours = Math.max(...loads.map(getPlanned))

  return (
    <Card>
      <header className="flex flex-wrap items-center justify-between gap-2">
        <p className="m-0 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-accent">
          <dc.Icon icon="chart-column" className="size-4" />
          Carga semanal
        </p>
        <AddWeekModal />
        <p className="m-0 w-full text-xs text-primary-300">
          Esta semana {formatHours(current.completed)} /{' '}
          {formatHours(getPlanned(current))} · Media de las {WEEKS - 1}{' '}
          anteriores {formatHours(average)}
        </p>
      </header>
      <div className="flex items-end gap-2">
        {loads.map((load) => (
          <WeekColumn
            key={load.tag}
            load={load}
            maxHours={maxHours}
            isCurrent={load === current}
          />
        ))}
      </div>
      <ul className="m-0 flex list-none flex-wrap gap-3 p-0 text-xs text-primary-300">
        {[...SEGMENTS].reverse().map((segment) => (
          <li key={segment.key} className="flex items-center gap-1">
            <span className={`size-2 rounded-full ${segment.className}`} />
            {segment.label}
          </li>
        ))}
      </ul>
    </Card>
  )
}
