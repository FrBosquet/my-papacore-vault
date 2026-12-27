import { TaskToolbar } from '../components/tasks/task-toolbar'
import { TASK_QUERY_SETTINGS } from '../utils/tasks'

export const TaskManager = () => {
  const thisTask = dc.useCurrentFile(TASK_QUERY_SETTINGS)

  return <TaskToolbar task={thisTask} />
}
