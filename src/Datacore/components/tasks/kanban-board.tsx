import type { MarkdownPage } from '@blacksmithgu/datacore'
import { usePendingNotes, usePendingUpdates } from '../../hooks/pending'
import { getFrontmatterValue } from '../../utils/markdown'
import type { PendingNote } from '../../utils/pending'
import {
  addToWeek,
  getNewTaskValues,
  getPendingStatus,
  getTaskWeekTagFromDate,
  isDiscarded,
  moveToDone,
  moveToInReview,
  moveToOngoing,
  removeFromWeek,
  type STATUSES,
  TASKS_FOLDER,
  taskSorter,
} from '../../utils/tasks'
import { getTodayDatetime } from '../../utils/time'
import { Card } from '../shared/card'
import { KanbanColumn, type KanbanColumnKey } from './kanban-column'

type Status = (typeof STATUSES)[number]

const KANBAN_COLUMNS: Array<{ key: Status; label: string }> = [
  { key: 'backlog', label: 'Backlog' },
  { key: 'this-week', label: 'This Week' },
  { key: 'ongoing', label: 'Ongoing' },
  { key: 'in-review', label: 'In Review' },
  { key: 'done', label: 'Done' },
]

export const KanbanBoard = ({
  tasks,
  carryOvers,
}: {
  tasks: MarkdownPage[]
  carryOvers?: MarkdownPage[]
}) => {
  const today = getTodayDatetime()
  const weekTag = getTaskWeekTagFromDate(today)
  const [draggingTaskId, setDraggingTaskId] = dc.useState<string | null>(null)
  const [dragOverColumn, setDragOverColumn] = dc.useState<string | null>(null)
  const showCarryOvers = carryOvers !== undefined
  // With carryovers, `tasks` are only those of this week
  const boardWeek = showCarryOvers ? weekTag : undefined

  const getPendingUpdate = usePendingUpdates()
  const pendingNotes = usePendingNotes(TASKS_FOLDER, tasks)

  const columns = dc.useMemo(() => {
    const statusColumns = showCarryOvers
      ? KANBAN_COLUMNS.filter((column) => column.key !== 'backlog')
      : KANBAN_COLUMNS

    if (!carryOvers?.length) return statusColumns

    return [{ key: 'carryover' as const, label: 'Carryover' }, ...statusColumns]
  }, [carryOvers, showCarryOvers])

  // Tasks being saved are already placed in the column they are moving to
  const tasksByStatus: Record<Status, MarkdownPage[]> = {
    backlog: [],
    'this-week': [],
    ongoing: [],
    'in-review': [],
    done: [],
  }
  const skeletonsByStatus: Record<Status, PendingNote[]> = {
    backlog: [],
    'this-week': [],
    ongoing: [],
    'in-review': [],
    done: [],
  }

  for (const task of tasks) {
    if (isDiscarded(task)) continue
    const status =
      getPendingStatus(task, getPendingUpdate(task), boardWeek) ??
      getFrontmatterValue<Status>(task, 'status')
    const key = status && status in tasksByStatus ? status : 'backlog'
    tasksByStatus[key].push(task)
  }

  // Both lists can have the same task for a moment, while they update
  const taskIds = new Set(tasks.map((task) => task.$id))
  const carryOverTasks: MarkdownPage[] = []

  for (const task of carryOvers ?? []) {
    if (taskIds.has(task.$id)) continue
    const status = getPendingStatus(task, getPendingUpdate(task), weekTag)
    if (status) tasksByStatus[status].push(task)
    else carryOverTasks.push(task)
  }

  for (const group of [...Object.values(tasksByStatus), carryOverTasks]) {
    group.sort(taskSorter)
  }

  for (const note of pendingNotes) {
    const { status, weekTag: noteWeek } = getNewTaskValues(note)
    if (boardWeek && noteWeek !== boardWeek) continue
    skeletonsByStatus[status].push(note)
  }

  const handleDragStart = (event: DragEvent, task: MarkdownPage) => {
    event.dataTransfer?.setData('text/plain', task.$id)
    event.dataTransfer?.setData('application/x-task-id', task.$id)
    if (event.dataTransfer) {
      event.dataTransfer.effectAllowed = 'move'
    }
    setDraggingTaskId(task.$id)
  }

  const handleDrop = (event: DragEvent, nextStatus: KanbanColumnKey) => {
    event.preventDefault()
    if (nextStatus === 'carryover') {
      setDraggingTaskId(null)
      setDragOverColumn(null)
      return
    }

    const taskId =
      event.dataTransfer?.getData('application/x-task-id') ||
      event.dataTransfer?.getData('text/plain') ||
      draggingTaskId
    if (!taskId) return
    const task = [...(carryOvers ?? []), ...tasks].find(
      (candidate) => candidate.$id === taskId
    )
    if (!task) return

    switch (nextStatus) {
      case 'backlog':
        removeFromWeek(task)
        break
      case 'this-week':
        addToWeek(task, weekTag)
        break
      case 'ongoing': {
        const fromCarryover = (carryOvers ?? []).some(
          (candidate) => candidate.$id === task.$id
        )
        moveToOngoing(task, fromCarryover ? weekTag : undefined)
        break
      }
      case 'in-review':
        moveToInReview(task)
        break
      case 'done':
        moveToDone(task)
        break
    }

    setDraggingTaskId(null)
    setDragOverColumn(null)
  }

  const handleDragEnd = () => {
    setDraggingTaskId(null)
    setDragOverColumn(null)
  }

  const handleColumnDragOver = (event: DragEvent, status: KanbanColumnKey) => {
    if (status === 'carryover') return
    event.preventDefault()
    setDragOverColumn(status)
  }

  return (
    <Card>
      <section className="flex gap-2 overflow-x-auto min-w-0">
        {columns.map((column) => (
          <KanbanColumn
            key={column.key}
            label={column.label}
            status={column.key}
            tasks={
              column.key === 'carryover'
                ? carryOverTasks
                : tasksByStatus[column.key]
            }
            skeletons={
              column.key === 'carryover' ? [] : skeletonsByStatus[column.key]
            }
            isDragOver={dragOverColumn === column.key}
            onDragOver={handleColumnDragOver}
            onDragLeave={() => setDragOverColumn(null)}
            onDrop={handleDrop}
            onDragStartTask={handleDragStart}
            onDragEndTask={handleDragEnd}
            draggingTaskId={draggingTaskId}
          />
        ))}
      </section>
    </Card>
  )
}
