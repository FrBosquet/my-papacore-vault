import type { MarkdownPage } from '@blacksmithgu/datacore'
import type { DateTime } from 'luxon'
import { usePendingUpdate } from '../../hooks/pending'
import { classMerge } from '../../utils/classMerge'
import { getFrontmatterValue } from '../../utils/markdown'
import { isPhone } from '../../utils/platform'
import {
  addToWeek,
  getTaskWeekTagFromDate,
  getWeekFromTag,
  getWeekFromTags,
  isJustCreated,
  moveToDiscarded,
  removeFromWeek,
  type STATUSES,
} from '../../utils/tasks'
import { getContextualUpdateLabel, getTodayDatetime } from '../../utils/time'
import { LogAnnotationForm } from '../logs/log-annotation-form'
import { ContextMenu } from '../shared/context-menu'
import { Dialog, useDialog } from '../shared/dialog'
import { Link } from '../shared/link'
import { LoadingIcon } from '../shared/loading-icon'
import { ModalHeader } from '../shared/typography'
import { ClaudeTaskDialog, useClaudeTask } from './claude-task-dialog'
import { KanbanDueBadge } from './kanban-due-badge'
import { KanbanMetaBadge } from './kanban-meta-badge'
import {
  ongoingTaskShimmerBandClassName,
  ongoingTaskShimmerClassName,
} from './ongoing-task'
import {
  getTaskContextOptions,
  type TaskMenuAction,
} from './task-context-options'
import { TaskTypeBadge } from './task-type'
import { getWeekColorClass } from './week-color'

// Same size for the type and week badges, so they line up with the kebab menu.
const footerBadgeClassName = 'text-[0.65rem] px-1.5 py-1'

interface Props {
  task: MarkdownPage
  status: (typeof STATUSES)[number]
  onDragStart: (event: DragEvent, task: MarkdownPage) => void
  onDragEnd: () => void
  isDragging: boolean
}

export const KanbanTaskCard = ({
  task,
  status,
  onDragStart,
  onDragEnd,
  isDragging,
}: Props) => {
  const due = getFrontmatterValue<DateTime>(task, 'due')
  const done = getFrontmatterValue<DateTime>(task, 'done')
  const parent = task.value('parent')
  const weekTag = getWeekFromTags(task)

  const project = dc.useMemo(() => {
    if (!parent || typeof parent !== 'object' || !('path' in parent))
      return undefined

    return dc.query<MarkdownPage>(`
      @page AND $path = "${parent.path}"
    `)?.[0]
  }, [parent])

  const { ref: dialogRef, open, close } = useDialog()
  const claude = useClaudeTask(task)
  const isSaving = usePendingUpdate(task) !== undefined
  const isDone = status === 'done'
  const isInReview = status === 'in-review'
  const isCompleted = isInReview || isDone
  const isOngoing = status === 'ongoing'

  const target = dc.useMemo(() => {
    const candidate = getTodayDatetime()

    if (candidate.weekday > 6) {
      return candidate.plus({ weeks: 1 })
    }

    return candidate
  }, [])
  const targetWeekTag = getTaskWeekTagFromDate(target)

  const handleUpdateTask = (action: TaskMenuAction) => {
    switch (action) {
      case 'backlog':
        removeFromWeek(task)
        break
      case 'this-week':
        addToWeek(task, targetWeekTag)
        break
      case 'push-forward':
        addToWeek(task, getTaskWeekTagFromDate(target.plus({ weeks: 1 })))
        break
      case 'discard':
        moveToDiscarded(task)
        break
    }
  }

  const options = getTaskContextOptions({
    task,
    weekTag: targetWeekTag,
    updater: handleUpdateTask,
    openAnnotateDialog: open,
    openClaude: claude.launch,
  })

  return (
    <>
      <Dialog dialogRef={dialogRef} hideTrigger>
        <ModalHeader>{task.$name}</ModalHeader>
        <LogAnnotationForm targetPage={task} onSubmit={close} />
      </Dialog>
      <ClaudeTaskDialog task={task} dialog={claude.dialog} />
      <div
        aria-busy={isSaving}
        className={classMerge(
          'relative transition-opacity',
          isSaving && 'opacity-60',
          isJustCreated(task) && 'animate-fade-in motion-reduce:animate-none'
        )}
      >
        <button
          data-dragging={isDragging}
          type="button"
          draggable={!isSaving}
          onDragStart={(event: DragEvent) => onDragStart(event, task)}
          onDragEnd={onDragEnd}
          className={classMerge(
            'relative block rounded-md p-2 border border-transparent hover:border-primary-700 cursor-grab shadow-none w-full h-[unset] overflow-clip',
            isOngoing ? 'isolate bg-contrast-900' : 'bg-primary-800',
            isCompleted && 'bg-green-300 text-primary-950',
            isDone && 'opacity-70'
          )}
        >
          {isOngoing && (
            <span aria-hidden className={ongoingTaskShimmerClassName}>
              <span className={ongoingTaskShimmerBandClassName} />
            </span>
          )}
          <span className="relative z-10 block space-y-2">
            <header className="flex justify-between items-center gap-1">
              {project && (
                <Link
                  path={project.$path}
                  className="bg-contrast-400 text-contrast-950 hover:bg-contrast-500 block text-[0.45rem] leading-none px-1 py-0.5 rounded-full font-semibold uppercase whitespace-nowrap overflow-hidden text-ellipsis w-auto max-w-full min-w-0 shrink"
                >
                  {project.$name}
                </Link>
              )}
              {!done && <KanbanDueBadge due={due} />}
            </header>
            <Link
              path={task.$path}
              variant="plain"
              onLongPress={open}
              className={classMerge(
                'block w-full text-left whitespace-normal wrap-break-word',
                isCompleted && 'text-primary-950 hover:text-primary-50'
              )}
            >
              {task.$name}
            </Link>
            <footer className="flex justify-between items-center gap-1">
              {/* Phone columns are too narrow for the date and the badges. */}
              {!isPhone() && (
                <KanbanMetaBadge>
                  {done
                    ? `Completado ${done.toLocaleString()}`
                    : getContextualUpdateLabel(task.$mtime)}
                </KanbanMetaBadge>
              )}
              <span className="flex items-center gap-1.5 shrink-0 min-h-5 pr-6">
                <TaskTypeBadge task={task} className={footerBadgeClassName} />
                {weekTag && (
                  <KanbanMetaBadge
                    className={classMerge(
                      getWeekColorClass(getWeekFromTag(weekTag)),
                      footerBadgeClassName
                    )}
                  >
                    W{getWeekFromTag(weekTag).toString().padStart(2, '0')}
                  </KanbanMetaBadge>
                )}
              </span>
            </footer>
          </span>
        </button>
        <ContextMenu
          variant="plain"
          className={classMerge(
            'absolute right-2 bottom-2 z-20 flex size-5 items-center justify-center',
            isCompleted && 'text-primary-950 hover:text-primary-800'
          )}
          options={options}
          disabled={isSaving}
        >
          <LoadingIcon
            icon="ellipsis-vertical"
            isLoading={isSaving}
            className="size-3"
          />
        </ContextMenu>
      </div>
    </>
  )
}
