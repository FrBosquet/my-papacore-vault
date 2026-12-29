import type { MarkdownPage } from '@blacksmithgu/datacore'
import { KanbanBoard } from '../components/tasks/kanban-board'
import { LIVE_QUERY_SETTINGS } from '../utils/pending'

export const Kanban = () => {
  const tasks = dc.useQuery<MarkdownPage>(
    `
    @page
    AND path("Kanban/Tasks")
  `,
    LIVE_QUERY_SETTINGS
  )

  return <KanbanBoard tasks={tasks} />
}
