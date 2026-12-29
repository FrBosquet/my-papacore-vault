import type { MarkdownPage } from '@blacksmithgu/datacore'
import { usePendingNotes } from '../../hooks/pending'
import { useLocalState } from '../../utils/local-storage'
import { LIVE_QUERY_SETTINGS } from '../../utils/pending'
import {
  getPathFromTag,
  getPendingTasksByMoment,
  getTasksByMoment,
  getTaskWeekTagFromDate,
  getWeekTagWithOffset,
  TASKS_FOLDER,
  taskSorter,
} from '../../utils/tasks'
import { getTodayDatetime } from '../../utils/time'
import { Button } from '../shared/button'
import { Card } from '../shared/card'
import { ContextMenu } from '../shared/context-menu'
import { Link } from '../shared/link'
import { Scroller } from '../shared/scroller'
import { AddTaskModal } from './add-modal'
import { KanbanBoard } from './kanban-board'
import { openWeekNote } from './task-context-options'
import { TaskRow } from './task-row'
import { TaskRowSkeleton } from './task-skeleton'

export const TasksWidget = () => {
  const today = getTodayDatetime()
  const weekTag = getTaskWeekTagFromDate(today)
  const [isKanban, setIsKanban] = useLocalState(
    'papacore:task:widget:is-kanban',
    false
  )

  const tasks = dc.useQuery<MarkdownPage>(
    `
    @page
    AND path("Kanban/Tasks")
    AND #${weekTag}
  `,
    LIVE_QUERY_SETTINGS
  )

  const tasksNotInThisWeek = dc.useQuery<MarkdownPage>(
    `
    @page
    AND path("Kanban/Tasks")
    AND !["backlog", "in-review", "done", "discarded"].contains(status)
    AND !#${weekTag}
  `,
    LIVE_QUERY_SETTINGS
  )

  const skeletons = getPendingTasksByMoment(
    usePendingNotes(TASKS_FOLDER, tasks),
    weekTag
  ).present

  const carryOver = getTasksByMoment(tasksNotInThisWeek, weekTag).carryOver
  const carryOverCount = carryOver.length

  const currentWeekPath = getPathFromTag(weekTag)
  const previousWeekTag = getWeekTagWithOffset(weekTag, -1)
  const nextWeekTag = getWeekTagWithOffset(weekTag, 1)

  return (
    <Card>
      <header className="flex justify-between items-center gap-2">
        <Link
          path={currentWeekPath}
          icon="kanban"
          createIfNotExists
          template="week"
        >
          Tasks (#{weekTag} | {tasks.length})
        </Link>
        <div className="flex items-center gap-2">
          {carryOverCount > 0 && (
            <Link
              path={currentWeekPath}
              createIfNotExists
              template="week"
              variant="button"
              size="sm"
              className="bg-transparent text-red-400 hover:bg-transparent hover:text-red-300 active:bg-transparent active:text-red-200 shadow-none whitespace-nowrap shrink-0"
            >
              {carryOverCount} carryover{carryOverCount === 1 ? '' : 's'}
            </Link>
          )}
          <Button onClick={() => setIsKanban((current) => !current)} size="sm">
            {isKanban ? 'List' : 'Kanban'}
          </Button>
        </div>
        <AddTaskModal />
        <ContextMenu
          variant="plain"
          className="flex size-6 shrink-0 items-center justify-center"
          options={[
            {
              icon: 'chevron-left',
              label: `Ver semana anterior (${previousWeekTag})`,
              action: () => openWeekNote(previousWeekTag),
            },
            {
              icon: 'chevron-right',
              label: `Ver semana siguiente (${nextWeekTag})`,
              action: () => openWeekNote(nextWeekTag),
            },
          ]}
        >
          <dc.Icon icon="ellipsis-vertical" className="size-4" />
        </ContextMenu>
      </header>
      {isKanban ? (
        <KanbanBoard tasks={tasks} carryOvers={carryOver} />
      ) : (
        <Scroller className="max-h-100" wrapperClassName="gap-2">
          {skeletons.map((note) => (
            <TaskRowSkeleton key={note.path} note={note} />
          ))}
          {tasks.sort(taskSorter).map((task) => (
            <TaskRow key={task.$id} task={task} />
          ))}
        </Scroller>
      )}
    </Card>
  )
}
