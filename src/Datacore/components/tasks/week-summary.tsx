import type { MarkdownPage } from '@blacksmithgu/datacore'
import { summarizeComplexity, TASK_TYPES } from '../../utils/tasks'
import { TASK_TYPE_META } from './task-type'

const formatHours = (hours: number) => `${hours}h`

/**
 * Hours planned for a week, how many are done, and how they split
 * between bugs, improvements, features and chores.
 */
export const WeekSummary = ({ tasks }: { tasks: MarkdownPage[] }) => {
  const { total, completed, byType, unestimated } = summarizeComplexity(tasks)

  const segments = [
    ...TASK_TYPES.map((type) => ({
      key: type,
      hours: byType[type],
      label: TASK_TYPE_META[type].label,
      barClassName: TASK_TYPE_META[type].barClassName,
    })),
    {
      key: 'none',
      hours: byType.none,
      label: 'Sin tipo',
      barClassName: 'bg-primary-600',
    },
  ].filter((segment) => segment.hours > 0)

  return (
    <section className="flex flex-col gap-2 rounded-md bg-primary-950 p-2">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="m-0 flex items-center gap-1 text-sm font-semibold">
          <dc.Icon icon="hourglass" className="size-3" />
          {formatHours(completed)} / {formatHours(total)} completadas
        </p>
        {unestimated > 0 && (
          <p className="m-0 text-xs text-primary-400">
            {unestimated} sin estimar
          </p>
        )}
      </header>
      {total > 0 && (
        <div className="flex h-2 w-full overflow-hidden rounded-full bg-primary-800">
          {segments.map((segment) => (
            <span
              key={segment.key}
              data-label={`${segment.label} · ${formatHours(segment.hours)}`}
              className={segment.barClassName}
              style={{ width: `${(segment.hours / total) * 100}%` }}
            />
          ))}
        </div>
      )}
      <ul className="m-0 flex list-none flex-wrap gap-3 p-0 text-xs">
        {TASK_TYPES.map((type) => {
          const meta = TASK_TYPE_META[type]
          const hours = byType[type]
          const share = total > 0 ? Math.round((hours / total) * 100) : 0

          return (
            <li
              key={type}
              className={
                hours > 0
                  ? 'flex items-center gap-1'
                  : 'flex items-center gap-1 text-primary-600'
              }
            >
              <span
                className={`flex size-4 items-center justify-center rounded-full ${meta.className}`}
              >
                <dc.Icon icon={meta.icon} className="size-2.5" />
              </span>
              {meta.label} {formatHours(hours)}
              {hours > 0 && (
                <span className="text-primary-400">({share}%)</span>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
