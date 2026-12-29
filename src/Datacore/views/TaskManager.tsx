import { TaskToolbar } from '../components/tasks/task-toolbar'
import { LIVE_QUERY_SETTINGS } from '../utils/pending'

export const TaskManager = () => {
  const thisTask = dc.useCurrentFile(LIVE_QUERY_SETTINGS)

  return <TaskToolbar task={thisTask} />
}
