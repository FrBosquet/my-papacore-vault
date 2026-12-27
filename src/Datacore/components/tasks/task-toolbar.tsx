import type { MarkdownPage } from '@blacksmithgu/datacore'
import type { DateTime } from 'luxon'
import { usePendingUpdate } from '../../hooks/pending'
import { classMerge } from '../../utils/classMerge'
import { getFrontmatterValue } from '../../utils/markdown'
import { isPhone } from '../../utils/platform'
import {
  getTaskWeekTagFromDate,
  getWeekFromTag,
  getWeekFromTags,
  isCarryoverTag,
  type WeekTag,
} from '../../utils/tasks'
import { getTodayDatetime } from '../../utils/time'
import { LogAnnotationForm } from '../logs/log-annotation-form'
import { ContextMenu } from '../shared/context-menu'
import { Dialog, useDialog } from '../shared/dialog'
import { LoadingIcon } from '../shared/loading-icon'
import { Toolbar } from '../shared/toolbar'
import { getToolbarPillClassName } from '../shared/toolbar-pill'
import { ModalHeader } from '../shared/typography'
import { ClaudeTaskDialog, useClaudeTask } from './claude-task-dialog'
import { getTaskContextOptions, openWeekNote } from './task-context-options'
import {
  DueBadge,
  ProjectBadge,
  TaskTimeline,
  useTaskProject,
  useTaskUpdater,
} from './task-row'
import { TaskComplexitySelect, TaskTypeSelect } from './task-type'
import { getWeekColorClass } from './week-color'

const weekLabel = (tag: WeekTag) =>
  `W${getWeekFromTag(tag).toString().padStart(2, '0')}`

/**
 * Pill with the task's week that opens the week note (Ctrl/Cmd + click:
 * new tab). A red counter on its corner tells how many weeks the task was
 * carried over from.
 */
const WeekBadge = ({
  weekTag,
  carriedFrom,
}: {
  weekTag: WeekTag
  carriedFrom: WeekTag[]
}) => {
  const phone = isPhone()
  const isCurrentWeek = weekTag === getTaskWeekTagFromDate(getTodayDatetime())
  const tooltip = [
    `Ver semana (${weekTag})`,
    carriedFrom.length > 0 &&
      `Arrastrada desde ${carriedFrom.map(weekLabel).join(', ')}`,
  ]
    .filter(Boolean)
    .join(' · ')

  return (
    <span className="flex items-center gap-2">
      <button
        type="button"
        data-label={tooltip}
        className={classMerge(
          'relative appearance-none border-none shadow-none m-0 cursor-pointer flex items-center gap-1 rounded-full font-semibold uppercase leading-none transition-opacity hover:opacity-80',
          getToolbarPillClassName(),
          getWeekColorClass(getWeekFromTag(weekTag))
        )}
        onClick={(e) => openWeekNote(weekTag, e.ctrlKey || e.metaKey)}
      >
        {!phone && <dc.Icon icon="calendar" className="size-3" />}
        {weekLabel(weekTag)}
        {carriedFrom.length > 0 && (
          <span
            className={`absolute -top-1.5 -right-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-red-100 ${phone ? 'text-[0.7rem]' : 'text-[0.6rem]'}`}
          >
            +{carriedFrom.length}
          </span>
        )}
      </button>
      {isCurrentWeek && !phone && (
        <span className="text-[0.75rem] font-semibold uppercase text-primary-400">
          Esta semana
        </span>
      )}
    </span>
  )
}

/** For tasks out of any week that were carried over before. */
const AttemptedWeeks = ({ carriedFrom }: { carriedFrom: WeekTag[] }) => (
  <span
    data-label={`Semanas: ${carriedFrom.map(weekLabel).join(', ')}`}
    className={classMerge(
      'flex items-center gap-1 text-[0.75rem] font-semibold uppercase leading-none text-red-400',
      isPhone() && 'text-[0.9rem]'
    )}
  >
    <dc.Icon icon="calendar-x" className="size-3" />
    Intentado en {carriedFrom.length}{' '}
    {carriedFrom.length === 1 ? 'semana' : 'semanas'}
  </span>
)

/** Green tick for tasks done this week; clicking it sends them back to review. */
const DoneCheck = ({
  done,
  isSaving,
  onReopen,
}: {
  done?: DateTime
  isSaving: boolean
  onReopen: () => void
}) => (
  <button
    type="button"
    data-label={[
      done ? `Completada el ${done.toLocaleString()}` : 'Completada',
      'Volver a revisión',
    ].join(' · ')}
    className={classMerge(
      'appearance-none border-none shadow-none m-0 p-0 size-6 cursor-pointer flex items-center justify-center rounded-full bg-green-900 text-green-300 transition-colors hover:bg-green-800',
      isPhone() && 'size-8'
    )}
    disabled={isSaving}
    onClick={onReopen}
  >
    <LoadingIcon icon="check" isLoading={isSaving} className="size-4" />
  </button>
)

/**
 * Bar pinned to the top of a task note: status timeline, type and
 * complexity dropdowns, week link, project, due date and task menu. On phones
 * it is a compact row, and the project and Claude are only in the menu.
 */
export const TaskToolbar = ({ task }: { task: MarkdownPage }) => {
  const { ref: dialogRef, open: openAnnotateDialog, close } = useDialog()
  const claude = useClaudeTask(task)
  const project = useTaskProject(task)
  const { update, targetWeekTag } = useTaskUpdater(task)
  const pending = usePendingUpdate(task)
  // The menu is the only control here that changes the week
  const isMenuSaving = pending !== undefined && 'tags' in pending

  const phone = isPhone()
  const weekTag = getWeekFromTags(task)
  const isCurrentWeek = weekTag === getTaskWeekTagFromDate(getTodayDatetime())
  const options = getTaskContextOptions({
    task,
    weekTag: targetWeekTag,
    updater: update,
    openAnnotateDialog,
    openClaude: claude.launch,
  })

  const due = getFrontmatterValue<DateTime>(task, 'due')
  const done = getFrontmatterValue<DateTime>(task, 'done')
  const status = getFrontmatterValue<string>(task, 'status')
  const tags = getFrontmatterValue<string[]>(task, 'tags')
  const carriedFrom = (tags ?? [])
    .filter(isCarryoverTag)
    .map((tag) => tag.replace('carryover-', '') as WeekTag)
    .filter((tag, index, all) => tag !== weekTag && all.indexOf(tag) === index)
    .sort()

  return (
    <>
      <Toolbar className={phone ? 'gap-1' : undefined}>
        {status === 'done' ? (
          // Only this week's tasks: reopening keeps the week tag, so an older
          // task would sit in review in a past week.
          isCurrentWeek && (
            <DoneCheck
              done={done}
              isSaving={pending !== undefined && 'status' in pending}
              onReopen={() => update('in-review')}
            />
          )
        ) : (
          <TaskTimeline task={task} large={phone} />
        )}
        <TaskTypeSelect task={task} />
        <TaskComplexitySelect task={task} />
        {weekTag ? (
          <WeekBadge weekTag={weekTag} carriedFrom={carriedFrom} />
        ) : (
          carriedFrom.length > 0 && <AttemptedWeeks carriedFrom={carriedFrom} />
        )}
        <div className="flex-1" />
        {project && !phone && (
          <ProjectBadge
            project={project}
            className={getToolbarPillClassName()}
          />
        )}
        {!done && (
          <DueBadge
            due={due}
            className={getToolbarPillClassName()}
            compact={phone}
          />
        )}
        {!phone && (
          <button
            type="button"
            aria-label="Trabajar con Claude"
            className="appearance-none bg-transparent border-none shadow-none m-0 p-0 size-6 cursor-pointer flex items-center justify-center text-muted transition-colors hover:text-fg"
            onClick={claude.launch}
          >
            <dc.Icon icon="bot" className="size-4" />
          </button>
        )}
        <ContextMenu
          variant="plain"
          className={classMerge(
            'flex size-6 items-center justify-center',
            phone && 'size-8 -mr-1.5'
          )}
          options={options}
          disabled={isMenuSaving}
        >
          <LoadingIcon
            icon="ellipsis-vertical"
            isLoading={isMenuSaving}
            className={phone ? 'size-5' : 'size-4'}
          />
        </ContextMenu>
      </Toolbar>
      <Dialog dialogRef={dialogRef} hideTrigger>
        <ModalHeader>{task.$name}</ModalHeader>
        <LogAnnotationForm targetPage={task} onSubmit={close} />
      </Dialog>
      <ClaudeTaskDialog task={task} dialog={claude.dialog} />
    </>
  )
}
