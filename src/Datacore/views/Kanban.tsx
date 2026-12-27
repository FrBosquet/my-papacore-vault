import type { MarkdownPage } from '@blacksmithgu/datacore'
import { KanbanBoard } from '../components/tasks/kanban-board'
import { TASK_QUERY_SETTINGS } from '../utils/tasks'

export const Kanban = () => {
  const tasks = dc.useQuery<MarkdownPage>(
    `
    @page
    AND path("Kanban/Tasks")
  `,
    TASK_QUERY_SETTINGS
  )

  return <KanbanBoard tasks={tasks} />
}
