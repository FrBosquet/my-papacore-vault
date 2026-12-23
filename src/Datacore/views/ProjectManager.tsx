import type { MarkdownPage } from '@blacksmithgu/datacore'
import type { IconName } from 'papacore'
import type { ComponentChildren } from 'preact'
import { ProjectToolbar } from '../components/projects/project-toolbar'
import { Button } from '../components/shared/button'
import { Card } from '../components/shared/card'
import { Dialog, useDialog } from '../components/shared/dialog'
import { Scroller } from '../components/shared/scroller'
import { TaskRow } from '../components/tasks/task-row'
import { createFromTemplate } from '../utils/files'
import { useLocalState } from '../utils/local-storage'
import {
  type DoneTaskGroup,
  getTasksByMoment,
  getTaskWeekTagFromDate,
  groupTasksByDoneRecency,
  moveToDone,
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

    await createFromTemplate(`Kanban/Tasks/${task}.md`, 'task', (content) => {
      content.setFrontmatter('parent', `"${thisProject.$link.toString()}"`)
      content.setFrontmatter('status', 'backlog')
      return content
    })

    target.reset()
  }

  const subtasks = dc.useQuery<MarkdownPage>(`
    @file AND path("Kanban/Tasks") AND parent = [[${thisProject.$name}]]
  `)

  const { past, present, future, nonWeek, carryOver, discarded } =
    getTasksByMoment(subtasks, getTaskWeekTagFromDate(getTodayDatetime()))

  const inReview = past.filter((task) => task.value('status') === 'in-review')

  const handleMarkAllDone = () => {
    inReview.forEach(moveToDone)
  }

  return (
    <Card>
      <ProjectToolbar project={thisProject} />
      {present.length > 0 && (
        <>
          <h3 className="uppercase p-0 m-0 text-sm tracking-wide font-semibold text-theme-accent">
            This week tasks: ({present.length})
          </h3>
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
      {carryOver.length > 0 && (
        <>
          <h3 className="uppercase p-0 m-0 text-sm tracking-wide font-semibold text-theme-accent">
            Carry over tasks: ({carryOver.length})
          </h3>
          {carryOver.sort(taskSorter).map((subtask) => (
            <TaskRow key={subtask.$id} task={subtask} />
          ))}
        </>
      )}

      {nonWeek.length > 0 && (
        <>
          <h3 className="uppercase p-0 m-0 text-sm tracking-wide font-semibold text-theme-accent">
            Pending tasks: ({nonWeek.length})
          </h3>
          {nonWeek.sort(taskSorter).map((subtask) => (
            <TaskRow key={subtask.$id} task={subtask} />
          ))}
        </>
      )}

      {future.length > 0 && (
        <FoldableSection
          title="Future tasks"
          count={future.length}
          projectPath={thisProject.$path}
        >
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
