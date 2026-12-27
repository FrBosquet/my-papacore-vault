/** biome-ignore-all lint/a11y/noStaticElementInteractions: I need to bypass button default styles */
/** biome-ignore-all lint/a11y/useKeyWithClickEvents: I need to bypass button default styles */
/** biome-ignore-all lint/a11y/useAriaPropsSupportedByRole: I need to bypass button default styles */
import type { DateTime } from 'luxon'
import { classMerge } from '../../utils/classMerge'
import { getDailyNoteDatetime, getFile, getLeaf } from '../../utils/files'
import { getYearColumn } from '../../utils/time'

export type GridDay = {
  /** Daily note of the day, opened on click */
  path: string
  /** Tooltip, the date by default */
  label?: string
  opacity?: number
}

/** The year of `refDate`, one cell per day, with `days` highlighted. */
export const YearGrid = ({
  days,
  refDate,
}: {
  days: GridDay[]
  refDate: DateTime
}) => {
  const firstDayOfYear = refDate.startOf('year')

  const [hoveredDate, setHoveredDate] = dc.useState<DateTime | undefined>(
    undefined
  )

  const handleMouseEnter = (date: DateTime) => {
    setHoveredDate(date)
  }

  const handleMouseLeave = () => {
    setHoveredDate(undefined)
  }

  return (
    <>
      {hoveredDate && (
        <div className="absolute top-0 right-0 bg-primary-950 p-2 z-10 text-sm uppercase font-semibold text-green-400">
          {hoveredDate.weekdayLong} W{hoveredDate.weekNumber}, {hoveredDate.day}{' '}
          {hoveredDate.monthLong} {hoveredDate.year}
        </div>
      )}
      <section
        className="grid gap-px"
        style={{
          'grid-template-columns': `repeat(${getYearColumn(refDate.endOf('year'))}, 1fr)`,
          'grid-template-rows': `repeat(7, 1fr)`,
        }}
      >
        {Array.from({ length: refDate.daysInYear }).map((_, index) => {
          const date = firstDayOfYear.plus({ days: index })
          const isToday = date.equals(refDate)
          const isInTheFuture = date.diff(refDate, 'days').days > 0
          const dayOfWeek = date.weekday

          return (
            <div
              onMouseEnter={() => handleMouseEnter(date)}
              onMouseLeave={handleMouseLeave}
              key={index}
              style={{
                'grid-column': getYearColumn(date),
                'grid-row': dayOfWeek,
              }}
              className={classMerge(
                'bg-primary-500 hover:bg-primary-600 aspect-square cursor-help',
                isToday && 'bg-contrast-500',
                isInTheFuture && 'bg-primary-800'
              )}
              aria-label={date.toLocaleString()}
            />
          )
        })}
        {days.map(({ path, label, opacity = 1 }) => {
          const date = getDailyNoteDatetime(path)

          if (date.year !== refDate.year) return null

          const handleClick = (e: MouseEvent) => {
            // copy navigation logic from link component
            const file = getFile(path)
            if (file) {
              const isCtrlPressed = e.ctrlKey || e.metaKey
              getLeaf(isCtrlPressed).openFile(file)
            }
          }

          return (
            <div
              onClick={handleClick}
              style={{
                'grid-column': getYearColumn(date),
                'grid-row': date.weekday,
                opacity,
              }}
              className="p-0 m-0 border-none bg-green-400 shadow-none cursor-pointer w-full aspect-square"
              onMouseEnter={() => handleMouseEnter(date)}
              onMouseLeave={handleMouseLeave}
              key={path}
              aria-label={label ?? date.toLocaleString()}
            />
          )
        })}
      </section>
    </>
  )
}
