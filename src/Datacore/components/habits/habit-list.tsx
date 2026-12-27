import type { MarkdownPage } from '@blacksmithgu/datacore'
import type { DateTime } from 'luxon'
import type { IconName } from 'papacore'
import { useFileFrontmatterState } from '../../hooks/frontmatter'
import { createFromTemplate, getFile } from '../../utils/files'
import {
  getCategoryLabel,
  getHabitStats,
  type Habit,
  type HabitStats,
} from '../../utils/habits'
import { getDailyNotePath, getRelativeDayLabel } from '../../utils/time'
import { Button } from '../shared/button'
import { Link } from '../shared/link'
import { ProgressBar } from '../shared/progress-bar'

const HEADER =
  'p-1 border-none bg-transparent text-left text-xs uppercase font-semibold text-primary-300 whitespace-nowrap'
const CELL =
  'px-1 py-0 border-none bg-transparent text-sm text-primary-100 whitespace-nowrap align-middle'
// Phones only have room for the name, the rate and the buttons
const WIDE_ONLY = 'hidden md:table-cell'

const CategorySelect = ({
  habit,
  categories,
}: {
  habit: Habit
  categories: string[]
}) => {
  const [category, setCategory, isLoading] = useFileFrontmatterState<string>(
    habit.path,
    'category'
  )

  return (
    <select
      aria-label={`Categoría de ${habit.label}`}
      className="h-6 py-0 pl-1 text-sm text-primary-300 capitalize bg-transparent border-none shadow-none cursor-pointer"
      value={category ?? ''}
      disabled={isLoading}
      onChange={(e) => setCategory(e.currentTarget.value || undefined)}
    >
      <option value="">-</option>
      {categories.map((option) => (
        <option key={option} value={option}>
          {getCategoryLabel(option)}
        </option>
      ))}
    </select>
  )
}

/** Marks the habit as done today, creating the daily note when missing. */
const DoneToggle = ({ habit, today }: { habit: Habit; today: DateTime }) => {
  const path = getDailyNotePath(today)
  const [isDone, setIsDone, isLoading] = useFileFrontmatterState<boolean>(
    path,
    habit.key
  )

  const handleClick = async () => {
    if (getFile(path)) {
      await setIsDone(isDone ? undefined : true)
      return
    }

    const file = await createFromTemplate(path, 'daily')
    if (!file) return

    // Datacore has not indexed the new note yet, so it is written directly
    await dc.app.fileManager.processFrontMatter(file, (frontmatter) => {
      frontmatter[habit.key] = true
    })
  }

  return (
    <Button
      variant="ghost"
      size="icon"
      icon={isDone ? 'circle-check-big' : 'circle'}
      className={isDone ? 'text-accent' : undefined}
      tooltip={
        isDone
          ? `Desmarcar ${habit.label} hoy`
          : `Marcar ${habit.label} como hecho hoy`
      }
      isLoading={isLoading}
      onClick={handleClick}
    />
  )
}

const HabitRow = ({
  habit,
  stats,
  today,
  categories,
}: {
  habit: Habit
  stats: HabitStats
  today: DateTime
  categories: string[]
}) => {
  const [, setPaused, isLoading] = useFileFrontmatterState<boolean>(
    habit.path,
    'paused'
  )

  return (
    <tr className="bg-transparent hover:bg-primary-900 border-b border-primary-900">
      {!habit.paused && (
        <td className={CELL}>
          <DoneToggle habit={habit} today={today} />
        </td>
      )}
      {/* max-w-0 lets the name be truncated instead of widening the table */}
      <td className={`${CELL} w-full max-w-0`}>
        <Link path={habit.path} icon={habit.icon as IconName | undefined}>
          <span className="min-w-0 truncate">{habit.label}</span>
        </Link>
      </td>
      <td className={`${CELL} ${WIDE_ONLY} pr-6`}>
        <CategorySelect habit={habit} categories={categories} />
      </td>
      {!habit.paused && (
        <>
          <td className={CELL}>
            <ProgressBar
              progress={stats.rate}
              className="w-10 md:w-40 max-md:[&>aside]:hidden"
            />
          </td>
          <td className={`${CELL} ${WIDE_ONLY} text-right`}>
            {stats.streak.type === 'streak' ? stats.streak.days : 0}
          </td>
        </>
      )}
      <td className={`${CELL} ${WIDE_ONLY} text-right`}>{stats.bestStreak}</td>
      <td className={`${CELL} ${habit.paused ? '' : WIDE_ONLY} md:pl-6`}>
        {stats.lastDone ? getRelativeDayLabel(stats.lastDone, today) : 'Nunca'}
      </td>
      <td className={CELL}>
        <Button
          variant="ghost"
          size="icon"
          icon={habit.paused ? 'play' : 'pause'}
          tooltip={`${habit.paused ? 'Reactivar' : 'Pausar'} ${habit.label}`}
          isLoading={isLoading}
          onClick={() => setPaused(!habit.paused)}
        />
      </td>
    </tr>
  )
}

/** `habits` are either all active or all paused: paused ones have fewer columns */
export const HabitList = ({
  habits,
  notes,
  today,
  categories,
  paused = false,
}: {
  habits: Habit[]
  notes: MarkdownPage[]
  today: DateTime
  /** The ones to choose from */
  categories: string[]
  paused?: boolean
}) => (
  <table className="w-full m-0 border-collapse">
    <thead>
      <tr className="bg-transparent">
        {!paused && <th className={HEADER}>Hoy</th>}
        <th className={HEADER}>Hábito</th>
        <th className={`${HEADER} ${WIDE_ONLY}`}>Categoría</th>
        {!paused && (
          <>
            <th className={HEADER}>30 días</th>
            <th className={`${HEADER} ${WIDE_ONLY} text-right`}>Racha</th>
          </>
        )}
        <th className={`${HEADER} ${WIDE_ONLY} text-right`}>Mejor racha</th>
        <th className={`${HEADER} ${paused ? '' : WIDE_ONLY} md:pl-6`}>
          Última vez
        </th>
        <th className={HEADER} />
      </tr>
    </thead>
    <tbody>
      {habits.map((habit) => (
        <HabitRow
          key={habit.key}
          habit={habit}
          stats={getHabitStats(habit, notes, today)}
          today={today}
          categories={categories}
        />
      ))}
    </tbody>
  </table>
)
