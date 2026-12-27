import type { MarkdownPage } from '@blacksmithgu/datacore'
import type { IconName } from 'papacore'
import type { ComponentChildren } from 'preact'
import { ProjectToolbar } from '../components/projects/project-toolbar'
import { Button } from '../components/shared/button'
import { Card } from '../components/shared/card'
import { Dialog, useDialog } from '../components/shared/dialog'
import { Scroller } from '../components/shared/scroller'
import { TaskRow } from '../components/tasks/task-row'
import { TaskRowSkeleton } from '../components/tasks/task-skeleton'
import { usePendingNotes, usePendingUpdates } from '../hooks/pending'
import { createFromTemplate } from '../utils/files'
import { useLocalState } from '../utils/local-storage'
import { trackCreation } from '../utils/pending'
import {
  type DoneTaskGroup,
  getNewTaskValues,
  getPendingTasksByMoment,
  getTasksByMoment,
  getTaskWeekTagFromDate,
  groupTasksByDoneRecency,
  moveToDone,
  type NewTaskValues,
  TASK_QUERY_SETTINGS,
  TASKS_FOLDER,
  taskSorter,
} from '../utils/tasks'
import { getTodayDatetime } from '../utils/time'

const PastTaskGroups = ({ groups }: { groups: DoneTaskGroup[] }) => (
  <>
    {groups.map((group, index) => (
      <div key={group.key} className={index === 0 ? undefined : 'mt-3'}>
        <h4 className="uppercase p-1 m-0 mb-1 text-xs tracking-wide font-semibold text-theme-accent">
          {group.label}
        </h4>
        {group.tasks.map((subtask) => (
          <TaskRow key={subtask.$id} task={subtask} />
        ))}
      </div>
    ))}
  </>
)

/** Folded by default. Remembers on this device whether it was left open. */
const FoldableSection = ({
  title,
  count,
  projectPath,
  actions,
  children,
}: {
  title: string
  count: number
  projectPath: string
  actions?: ComponentChildren
  children: ComponentChildren
}) => {
  const [open, setOpen] = useLocalState(
    `papacore:project:section-open:${projectPath}:${title}`,
    false
  )

  return (
    <section>
      <header className="flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          icon={open ? 'chevron-down' : 'chevron-right'}
          className="px-0 text-sm text-theme-accent hover:text-theme-accent-hover"
          onClick={() => setOpen((current) => !current)}
        >
          {title}: ({count})
        </Button>
        <div className="flex items-center gap-1">{actions}</div>
      </header>
      {open && children}
    </section>
  )
}

const TaskHistorySection = ({
  title,
  icon,
  tasks,
  projectPath,
  actions,
}: {
  title: string
  icon: IconName
  tasks: MarkdownPage[]
  projectPath: string
  actions?: ComponentChildren
}) => {
  const { ref: dialogRef } = useDialog()
  const groups = groupTasksByDoneRecency(tasks)

  return (
    <FoldableSection
      title={title}
      count={tasks.length}
      projectPath={projectPath}
      actions={
        <>
          <Dialog
            title={`${title} (${tasks.length})`}
            icon={icon}
            dialogRef={dialogRef}
            className="h-[calc(100vh-2rem)]"
            triggerProps={{
              icon: 'expand',
              size: 'icon',
              variant: 'ghost',
              label: null,
              tooltip: 'Ver todas',
            }}
          >
            <div className="min-h-0 flex-1 overflow-y-auto">
              <PastTaskGroups groups={groups} />
            </div>
          </Dialog>
          {actions}
        </>
      }
    >
      <Scroller className="max-h-56 mt-2">
        <PastTaskGroups groups={groups} />
      </Scroller>
    </FoldableSection>
  )
}

export const ProjectManager = () => {
  const thisProject = dc.useCurrentFile()
  const handleAddTask = async (e: Event) => {
    e.preventDefault()
    const target = e.currentTarget as HTMLFormElement
    const formData = new FormData(target)
    const task = formData.get('task') as string

    const path = `${TASKS_FOLDER}/${task}.md`
    const values: NewTaskValues = {
      status: 'backlog',
      parentPath: thisProject.$path,
    }

    const file = await trackCreation({ path, name: task, values }, () =>
      createFromTemplate(path, 'task', (content) => {
        content.setFrontmatter('parent', `"${thisProject.$link.toString()}"`)
        content.setFrontmatter('status', 'backlog')
        return content
      })
    )

    // On failure the input keeps the name, to fix it
    if (file) target.reset()
  }

  const subtasks = dc.useQuery<MarkdownPage>(
    `
    @file AND path("Kanban/Tasks") AND parent = [[${thisProject.$name}]]
  `,
    TASK_QUERY_SETTINGS
  )

  const weekTag = getTaskWeekTagFromDate(getTodayDatetime())
  const getPendingUpdate = usePendingUpdates()
  const pendingNotes = usePendingNotes(TASKS_FOLDER, subtasks).filter(
    (note) => getNewTaskValues(note).parentPath === thisProject.$path
  )
  const skeletons = getPendingTasksByMoment(pendingNotes, weekTag)

  const { past, present, future, nonWeek, carryOver, discarded } =
    getTasksByMoment(subtasks, weekTag)

  const inReview = past.filter((task) => task.value('status') === 'in-review')

  const handleMarkAllDone = () => {
    inReview.forEach(moveToDone)
  }

  return (
    <Card>
      <ProjectToolbar project={thisProject} />
      {present.length + skeletons.present.length > 0 && (
        <>
          <h3 className="uppercase p-0 m-0 text-sm tracking-wide font-semibold text-theme-accent">
            This week tasks: ({present.length + skeletons.present.length})
          </h3>
          {skeletons.present.map((note) => (
            <TaskRowSkeleton key={note.path} note={note} />
          ))}
          {present.sort(taskSorter).map((subtask) => (
            <TaskRow key={subtask.$id} task={subtask} />
          ))}
        </>
      )}

      <form className="flex gap-2 w-full" onSubmit={handleAddTask}>
        <input
          type="text"
          name="task"
          placeholder="Add a task"
          className="flex-1 rounded-none"
        />
        <Button type="submit" iconRight="plus">
          Add
        </Button>
      </form>
      {carryOver.length + skeletons.carryOver.length > 0 && (
        <>
          <h3 className="uppercase p-0 m-0 text-sm tracking-wide font-semibold text-theme-accent">
            Carry over tasks: ({carryOver.length + skeletons.carryOver.length})
          </h3>
          {skeletons.carryOver.map((note) => (
            <TaskRowSkeleton key={note.path} note={note} />
          ))}
          {carryOver.sort(taskSorter).map((subtask) => (
            <TaskRow key={subtask.$id} task={subtask} />
          ))}
        </>
      )}

      {nonWeek.length + skeletons.nonWeek.length > 0 && (
        <>
          <h3 className="uppercase p-0 m-0 text-sm tracking-wide font-semibold text-theme-accent">
            Pending tasks: ({nonWeek.length + skeletons.nonWeek.length})
          </h3>
          {skeletons.nonWeek.map((note) => (
            <TaskRowSkeleton key={note.path} note={note} />
          ))}
          {nonWeek.sort(taskSorter).map((subtask) => (
            <TaskRow key={subtask.$id} task={subtask} />
          ))}
        </>
      )}

      {future.length + skeletons.future.length > 0 && (
        <FoldableSection
          title="Future tasks"
          count={future.length + skeletons.future.length}
          projectPath={thisProject.$path}
        >
          {skeletons.future.map((note) => (
            <TaskRowSkeleton key={note.path} note={note} />
          ))}
          {future.sort(taskSorter).map((subtask) => (
            <TaskRow key={subtask.$id} task={subtask} />
          ))}
        </FoldableSection>
      )}

      {past.length > 0 && (
        <TaskHistorySection
          title="Past tasks"
          icon="history"
          tasks={past}
          projectPath={thisProject.$path}
          actions={
            inReview.length > 0 && (
              <Button
                iconRight="chevron-down"
                size="sm"
                isLoading={inReview.some(getPendingUpdate)}
                onClick={handleMarkAllDone}
              >
                Mark all done
              </Button>
            )
          }
        />
      )}

      {discarded.length > 0 && (
        <TaskHistorySection
          title="Discarded tasks"
          icon="trash"
          tasks={discarded}
          projectPath={thisProject.$path}
        />
      )}
    </Card>
  )
}
