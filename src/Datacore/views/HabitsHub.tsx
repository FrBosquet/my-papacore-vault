import type { MarkdownPage } from '@blacksmithgu/datacore'
import type { IconName } from 'papacore'
import { AddHabitModal } from '../components/habits/add-modal'
import { HabitList } from '../components/habits/habit-list'
import { Card } from '../components/shared/card'
import { DEFAULT_CATEGORY, HABITS_QUERY, toHabit } from '../utils/habits'
import { getTodayDatetime } from '../utils/time'

const Title = ({ icon, children }: { icon: IconName; children: string }) => (
  <div className="flex items-center gap-2 text-green-400">
    <dc.Icon icon={icon} />
    <h3 className="font-semibold uppercase tracking-wide p-0 m-0">
      {children}
    </h3>
  </div>
)

export const HabitsHub = () => {
  const habits = dc
    .useQuery<MarkdownPage>(HABITS_QUERY)
    .map(toHabit)
    .sort((a, b) => a.label.localeCompare(b.label))
  const notes = dc.useQuery<MarkdownPage>(`@page and path("Journal")`)
  const today = getTodayDatetime()

  const active = habits.filter((habit) => !habit.paused)
  const paused = habits.filter((habit) => habit.paused)
  const categories = [...new Set(habits.map(({ category }) => category))]
    .filter((category) => category !== DEFAULT_CATEGORY)
    .sort()
  const listProps = { notes, today, categories }

  return (
    <div className="flex flex-col gap-3">
      <Card>
        <header className="flex items-center justify-between gap-2">
          <Title icon="shell">{`Hábitos activos (${active.length})`}</Title>
          <AddHabitModal />
        </header>
        <HabitList habits={active} {...listProps} />
      </Card>
      {paused.length > 0 && (
        <Card>
          <Title icon="pause">{`Hábitos pausados (${paused.length})`}</Title>
          <HabitList habits={paused} {...listProps} paused />
        </Card>
      )}
    </div>
  )
}
