import type { MarkdownPage } from '@blacksmithgu/datacore'
import type { DateTime } from 'luxon'
import type { ComponentChildren } from 'preact'
import { usePendingUpdate } from '../../hooks/pending'
import { classMerge } from '../../utils/classMerge'
import { getFrontmatterValue } from '../../utils/markdown'
import { updatePage } from '../../utils/pending'
import {
  addToWeek,
  getDateFromWeekTag,
  getTaskWeekTagFromDate,
  getWeekFromTag,
  getWeekFromTags,
  isCarryoverTag,
  isDiscarded,
  isJustCreated,
  moveToDiscarded,
  moveToDone,
  moveToInReview,
  moveToOngoing,
  removeFromWeek,
  STATUSES,
  type WeekTag,
} from '../../utils/tasks'
import { getContextualUpdateLabel, getTodayDatetime } from '../../utils/time'
import { LogAnnotationForm } from '../logs/log-annotation-form'
import { Button } from '../shared/button'
import { ContextMenu, type ContextOption } from '../shared/context-menu'
import { Dialog, useDialog } from '../shared/dialog'
import { Link } from '../shared/link'
import { LoadingIcon } from '../shared/loading-icon'
import { ClaudeTaskDialog, useClaudeTask } from './claude-task-dialog'
import { ongoingTaskClassName } from './ongoing-task'
import {
  getTaskContextOptions,
  type TaskMenuAction,
} from './task-context-options'
import { TaskTypeBadge } from './task-type'
import { getWeekColorClass } from './week-color'

type Updater = (action: TaskMenuAction) => void

export const WeekBadge = ({
  task,
  weekTag,
  updater,
  openAnnotateDialog,
  openClaude,
}: {
  task: MarkdownPage
  weekTag?: WeekTag
  updater: Updater
  openAnnotateDialog: () => void
  openClaude: () => void
}) => {
  const pending = usePendingUpdate(task)
  // Every action of this menu changes the week, unlike the timeline
  const isSaving = pending !== undefined && 'tags' in pending
  const currentWeekTag = getWeekFromTags(task)

  const hasWeek = !!currentWeekTag

  if (hasWeek) {
    const week = getWeekFromTag(currentWeekTag)
    const options = getTaskContextOptions({
      task,
      weekTag,
      updater,
      openAnnotateDialog,
      openClaude,
    })

    return (
      <ContextMenu
        className={classMerge(
          'font-bold text-xs flex size-8 shrink-0 items-center justify-center p-1 hover:text-current',
          getWeekColorClass(week)
        )}
        options={options}
        disabled={pending !== undefined}
      >
        {isSaving ? (
          <LoadingIcon icon="calendar" isLoading className="size-4" />
        ) : (
          `W${week.toString().padStart(2, '0')}`
        )}
      </ContextMenu>
    )
  }

  const nextWeekTag = weekTag
    ? getTaskWeekTagFromDate(getDateFromWeekTag(weekTag).plus({ weeks: 1 }))
    : undefined

  const discarded = isDiscarded(task)

  const options: [ContextOption, ...ContextOption[]] = [
    {
      icon: 'calendar-plus',
      label: weekTag ? `Esta semana (${weekTag})` : 'Esta semana',
      action: () => updater('this-week'),
    },
    {
      icon: 'calendar-arrow-up',
      label: nextWeekTag ? `La que viene (${nextWeekTag})` : 'La que viene',
      action: () => updater('push-forward'),
    },
    {
      icon: 'bot',
      label: 'Trabajar con Claude',
      action: () => openClaude(),
    },
    { type: 'divider' },
    discarded
      ? {
          icon: 'archive-restore',
          label: 'Recuperar',
          action: () => updater('restore'),
        }
      : {
          icon: 'trash',
          label: 'Descartar',
          action: () => updater('discard'),
        },
  ]

  return (
    <ContextMenu
      className="font-bold text-xs flex size-8 shrink-0 items-center justify-center p-1 bg-primary-900 text-primary-300"
      options={options}
      disabled={pending !== undefined}
    >
      <LoadingIcon icon="plus" isLoading={isSaving} />
    </ContextMenu>
  )
}

export const Badge = ({
  children,
  className,
  tooltip,
}: {
  children: ComponentChildren
  className?: string
  tooltip?: string
}) => {
  return (
    <span
      data-label={tooltip}
      className={classMerge(
        'flex items-center gap-1 text-[0.45rem] leading-none px-1 py-0.5 rounded-full font-semibold uppercase whitespace-nowrap bg-theme-contrast',
        className
      )}
    >
      {children}
    </span>
  )
}

export const ProjectBadge = ({
  project,
  className,
}: {
  project: MarkdownPage
  className?: string
}) => {
  return (
    <Link
      path={project.$path}
      className={classMerge(
        'bg-contrast-400 text-contrast-950 hover:bg-contrast-500 flex items-center gap-1 text-[0.45rem] leading-none px-1 py-0.5 rounded-full font-semibold uppercase whitespace-nowrap w-auto grow-0',
        className
      )}
    >
      {project.$name}
    </Link>
  )
}

export const DueBadge = ({
  due,
  className,
  compact,
}: {
  due?: DateTime
  className?: string
  /** Only a short label, to fit in tight spaces, e.g. `6d` */
  compact?: boolean
}) => {
  if (!due) return null

  const daysLeft = Math.ceil(due.diffNow('days').days)

  if (daysLeft < 0) return null

  const colorClass =
    daysLeft <= 2
      ? 'bg-red-900 text-red-300'
      : daysLeft <= 3
        ? 'bg-yellow-900 text-yellow-300'
        : 'bg-blue-900 text-blue-300'

  const longLabel = daysLeft === 1 ? 'Mañana' : `En ${daysLeft} dias`
  const label = daysLeft === 0 ? 'Hoy' : compact ? `${daysLeft}d` : longLabel

  return (
    <Badge className={classMerge(colorClass, className)}>
      {!compact && <dc.Icon icon="clock" className="size-[1.2em]" />}
      {label}
    </Badge>
  )
}

export const TaskTimeline = ({
  task,
  large,
}: {
  task: MarkdownPage
  /** Bigger dots, easier to tap on phones */
  large?: boolean
}) => {
  const dotSize = large ? 'size-5' : 'size-4'
  const pending = usePendingUpdate(task)

  const status = getFrontmatterValue<(typeof STATUSES)[number]>(task, 'status')

  const handleAction = (e: MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    const action = (e.currentTarget as HTMLButtonElement)?.getAttribute(
      'data-action'
    )

    if (!action || pending) return
    if (action === 'backlog') {
      removeFromWeek(task)
    }

    if (action === 'this-week' && status !== 'this-week') {
      updatePage(task, { status: 'this-week', done: undefined })
    }

    if (action === 'ongoing' && status !== 'ongoing') {
      updatePage(task, { status: 'ongoing', done: undefined })
    }

    if (action === 'in-review') {
      if (status === 'in-review') {
        moveToDone(task)
      } else {
        moveToInReview(task)
      }
    }
  }

  const progress = (status ? STATUSES.indexOf(status) : 0) - 1
  const bgColor = [
    'var(--color-purple-300)',
    'var(--color-blue-300)',
    'var(--color-green-300)',
    'var(--color-green-500)',
  ][progress]

  // Changes of week are shown in the control that made them, not here
  const savingStatus =
    pending && !('tags' in pending) ? pending.status : undefined
  const renderSpinner = (dot: number) => (
    <LoadingIcon
      icon="loader"
      isLoading
      className={classMerge(
        'absolute inset-0 m-auto size-3',
        // Dots not reached yet are dark
        dot > progress ? 'text-primary-50' : 'text-primary-950'
      )}
    />
  )

  const progressWidth = Math.min(2, progress) / 2

  if (status === 'done') return null
  if (status === 'backlog') return null
  if (isDiscarded(task)) return null

  return (
    <section
      className="flex gap-2 items-center relative pr-2 shrink-0"
      style={{ '--bg-color': bgColor }}
    >
      <Button
        onClick={handleAction}
        dataAttributes={{ 'data-action': 'this-week' }}
        className={classMerge(
          'bg-(--bg-color) hover:bg-purple-500 rounded-full z-10',
          dotSize
        )}
        tooltip="Move to backlog"
      >
        {savingStatus === 'this-week' && renderSpinner(0)}
      </Button>
      <Button
        onClick={handleAction}
        dataAttributes={{ 'data-action': 'ongoing' }}
        className={classMerge(
          'bg-(--bg-color) hover:bg-blue-500 rounded-full z-10',
          dotSize,
          progress < 1 && 'bg-primary-600'
        )}
        tooltip="Move to in progress"
      >
        {savingStatus === 'ongoing' && renderSpinner(1)}
      </Button>
      <Button
        onClick={handleAction}
        dataAttributes={{ 'data-action': 'in-review' }}
        className={classMerge(
          'bg-(--bg-color) hover:bg-green-500 rounded-full z-10',
          dotSize,
          progress < 2 && 'bg-primary-600'
        )}
        tooltip={status === 'in-review' ? 'Mark done' : 'In review'}
      >
        {(savingStatus === 'in-review' || savingStatus === 'done') &&
          renderSpinner(2)}
      </Button>
      <div
        className="absolute inset-0 bg-(--bg-color) mx-2 h-1 top-1/2 -translate-y-1/2 scale-x-(--progress-width) origin-left transition-transform duration-300"
        style={{ '--progress-width': progressWidth }}
      />
    </section>
  )
}

export const useTaskProject = (task: MarkdownPage) => {
  const parent = task.value('parent')

  return dc.useMemo(() => {
    if (!parent || typeof parent !== 'object' || !('path' in parent))
      return undefined

    return dc.query<MarkdownPage>(`
      @page AND $path = "${parent.path}"
    `)?.[0]
  }, [parent])
}

/**
 * Applies a task menu action, resolving "this week" against `targetWeek`
 * (today when missing; Sunday already counts as next week).
 */
export const useTaskUpdater = (task: MarkdownPage, targetWeek?: DateTime) => {
  const target = dc.useMemo(() => {
    const candidate = targetWeek ?? getTodayDatetime()

    if (candidate.weekday > 6) {
      return candidate.plus({ weeks: 1 })
    }

    return candidate
  }, [targetWeek])

  const targetWeekTag = getTaskWeekTagFromDate(target)

  const update = (action: TaskMenuAction) => {
    switch (action) {
      case 'backlog':
        removeFromWeek(task)
        break
      case 'this-week':
        addToWeek(task, targetWeekTag)
        break
      case 'ongoing':
        moveToOngoing(task)
        break
      case 'in-review':
        moveToInReview(task)
        break
      case 'done':
        moveToDone(task)
        break
      case 'push-forward': {
        const nextWeek = target.plus({ weeks: 1 })
        const nextWeekTag = getTaskWeekTagFromDate(nextWeek)
        addToWeek(task, nextWeekTag)
        break
      }
      case 'discard':
        moveToDiscarded(task)
        break
      case 'restore':
        removeFromWeek(task)
        break
    }
  }

  return { update, targetWeekTag }
}

export const TaskRow = ({
  task,
  targetWeek,
  showCarryButton,
}: {
  task: MarkdownPage
  targetWeek?: DateTime
  showCarryButton?: boolean
}) => {
  const { ref: dialogRef, open: openAnnotateDialog, close } = useDialog()
  const claude = useClaudeTask(task)
  const pending = usePendingUpdate(task)

  const due = getFrontmatterValue<DateTime>(task, 'due')
  const done = getFrontmatterValue<DateTime>(task, 'done')
  const status = getFrontmatterValue<string>(task, 'status')
  const tags = getFrontmatterValue<string[]>(task, 'tags')
  const project = useTaskProject(task)

  const isDone = status === 'done'
  const discarded = isDiscarded(task)
  const { update: handleUpdateTask, targetWeekTag } = useTaskUpdater(
    task,
    targetWeek
  )

  const isOngoing = status === 'ongoing'
  const carryoverTags = tags?.filter((tag) => isCarryoverTag(tag))
  const carryoverCount = carryoverTags?.length ?? 0

  return (
    <Link
      variant="plain"
      path={task.$path}
      className={classMerge(
        'flex-col items-stretch gap-1 px-2 py-1.5',
        isOngoing ? ongoingTaskClassName : 'bg-primary-950',
        isJustCreated(task) && 'animate-fade-in motion-reduce:animate-none'
      )}
    >
      <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
        <p
          className={classMerge(
            'text-primary-300 text-xs whitespace-nowrap',
            done && !discarded && 'text-green-500'
          )}
        >
          {done
            ? `${discarded ? 'Descartado' : 'Completado'} ${done.toLocaleString()}`
            : getContextualUpdateLabel(task.$mtime)}
        </p>
        <div className="flex items-center gap-2 ml-auto">
          <TaskTypeBadge task={task} />
          {project && <ProjectBadge project={project} />}
          {!done && <DueBadge due={due} />}
        </div>
      </div>
      <div className="flex items-center gap-2 min-w-0">
        <WeekBadge
          task={task}
          weekTag={targetWeekTag}
          updater={handleUpdateTask}
          openAnnotateDialog={openAnnotateDialog}
          openClaude={claude.launch}
        />
        <p
          className={classMerge(
            'flex-1 min-w-0 break-words',
            isOngoing ? 'text-contrast-200 font-bold' : 'text-primary-300',
            done && 'text-green-600',
            (isDone || discarded) && 'line-through text-primary-600'
          )}
        >
          {task.$name}
          {carryoverCount > 0 && (
            <Badge
              className="bg-red-600 text-red-100 inline ml-2 align-middle"
              tooltip={`${carryoverCount} carryover${carryoverCount > 1 ? 's' : ''}`}
            >
              +{carryoverCount} semanas
            </Badge>
          )}
        </p>
        <TaskTimeline task={task} />
        {showCarryButton && (
          <Button
            size="icon-xs"
            className="shrink-0"
            tooltip="Añadir a esta semana"
            onClick={(e) => {
              e.preventDefault()
              e.stopPropagation()
              if (!pending) handleUpdateTask('this-week')
            }}
          >
            <LoadingIcon
              icon="calendar-arrow-up"
              isLoading={pending !== undefined && 'tags' in pending}
            />
          </Button>
        )}
      </div>
      <Dialog dialogRef={dialogRef} hideTrigger>
        <LogAnnotationForm targetPage={task} onSubmit={() => close()} />
      </Dialog>
      <ClaudeTaskDialog task={task} dialog={claude.dialog} />
    </Link>
  )
}
