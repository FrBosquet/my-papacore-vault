import { TaskToolbar } from '../components/tasks/task-toolbar'

export const TaskManager = () => {
  const thisTask = dc.useCurrentFile()

  return <TaskToolbar task={thisTask} />
}
