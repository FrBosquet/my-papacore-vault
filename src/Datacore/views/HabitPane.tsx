import type { MarkdownPage } from '@blacksmithgu/datacore'
import { Card } from '../components/shared/card'
import { Link } from '../components/shared/link'
import { YearGrid } from '../components/yeargraph/grid'
import { getDoneNotes, getHabitStats, toHabit } from '../utils/habits'
import { getRelativeDayLabel, getTodayDatetime } from '../utils/time'

const Stat = ({ label, value }: { label: string; value: string | number }) => (
  <div className="flex flex-col">
    <strong className="text-xl text-primary-100">{value}</strong>
    <span className="text-xs uppercase font-semibold text-primary-300">
      {label}
    </span>
  </div>
)

/** Stats of the habit whose note renders the view. */
export const HabitPane = () => {
  const habit = toHabit(dc.useCurrentFile() as MarkdownPage)
  const notes = dc.useQuery<MarkdownPage>(`@page and path("Journal")`)
  const today = getTodayDatetime()

  const { rate, streak, bestStreak, total, lastDone } = getHabitStats(
    habit,
    notes,
    today
  )

  return (
    <Card>
      <Link icon="shell" path="Habits/Hub.md">
        Hábitos
      </Link>
      <section className="flex flex-wrap gap-x-8 gap-y-3">
        <Stat label="30 días" value={`${Math.round(rate * 100)}%`} />
        <Stat
          label="Racha"
          value={streak.type === 'streak' ? streak.days : 0}
        />
        <Stat label="Mejor racha" value={bestStreak} />
        <Stat label="Total" value={total} />
        <Stat
          label="Última vez"
          value={lastDone ? getRelativeDayLabel(lastDone, today) : 'Nunca'}
        />
      </section>
      <div className="relative">
        <YearGrid
          refDate={today}
          days={getDoneNotes(habit.key, notes).map((note) => ({
            path: note.$path,
          }))}
        />
      </div>
    </Card>
  )
}
