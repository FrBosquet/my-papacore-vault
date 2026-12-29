import type { MarkdownPage } from '@blacksmithgu/datacore'
import type { IconName } from 'papacore'
import { usePendingUpdate } from '../../hooks/pending'
import { classMerge } from '../../utils/classMerge'
import { updatePage } from '../../utils/pending'
import { isPhone } from '../../utils/platform'
import {
  getTaskComplexity,
  getTaskType,
  TASK_COMPLEXITIES,
  TASK_TYPES,
  type TaskComplexity,
  type TaskType,
} from '../../utils/tasks'
import { ContextMenu, type ContextOption } from '../shared/context-menu'
import { LoadingIcon } from '../shared/loading-icon'
import {
  getToolbarIconClassName,
  getToolbarTriggerClassName,
} from '../shared/toolbar-pill'

export const TASK_TYPE_META: Record<
  TaskType,
  { label: string; icon: IconName; className: string; barClassName: string }
> = {
  bug: {
    label: 'Bug',
    icon: 'bug',
    className: 'bg-red-900 text-red-300',
    barClassName: 'bg-red-500',
  },
  improvement: {
    label: 'Mejora',
    icon: 'trending-up',
    className: 'bg-blue-900 text-blue-300',
    barClassName: 'bg-blue-500',
  },
  feature: {
    label: 'Feature',
    icon: 'sparkles',
    className: 'bg-purple-900 text-purple-300',
    barClassName: 'bg-purple-500',
  },
  chore: {
    label: 'Recado',
    icon: 'hammer',
    className: 'bg-amber-900 text-amber-300',
    barClassName: 'bg-amber-500',
  },
}

// From green (cheapest) to red (most expensive). Literal classes so
// Tailwind picks them up.
export const COMPLEXITY_COLOR: Record<TaskComplexity, string> = {
  0.5: 'bg-emerald-900 text-emerald-300',
  1: 'bg-green-900 text-green-300',
  2: 'bg-lime-900 text-lime-300',
  3: 'bg-yellow-900 text-yellow-300',
  5: 'bg-amber-900 text-amber-300',
  8: 'bg-orange-900 text-orange-300',
  13: 'bg-red-900 text-red-300',
}

export const formatComplexity = (complexity: TaskComplexity) => `${complexity}h`

/**
 * Pill with the task type icon and its complexity in hours.
 * Renders nothing when the task has neither.
 */
export const TaskTypeBadge = ({
  task,
  className,
}: {
  task: MarkdownPage
  className?: string
}) => {
  const type = getTaskType(task)
  const complexity = getTaskComplexity(task)

  if (!type && complexity == null) return null

  const meta = type ? TASK_TYPE_META[type] : undefined
  const tooltip = [
    meta?.label ?? 'Sin tipo',
    complexity != null ? formatComplexity(complexity) : 'sin complexity',
  ].join(' · ')

  return (
    <span
      data-label={tooltip}
      className={classMerge(
        'flex items-center gap-1 text-[0.45rem] leading-none px-1 py-0.5 rounded-full font-semibold uppercase whitespace-nowrap shrink-0',
        meta?.className ?? 'bg-primary-900 text-primary-300',
        className
      )}
    >
      <dc.Icon icon={meta?.icon ?? 'circle-dashed'} className="size-[1.2em]" />
      {complexity != null && formatComplexity(complexity)}
    </span>
  )
}

/** Dropdown that sets the task `type`. Shows only the icon on phones. */
export const TaskTypeSelect = ({ task }: { task: MarkdownPage }) => {
  const pending = usePendingUpdate(task)
  const isSaving = pending !== undefined && 'type' in pending
  const type = isSaving
    ? (pending.type as TaskType | undefined)
    : getTaskType(task)
  const meta = type ? TASK_TYPE_META[type] : undefined

  const options: ContextOption[] = [
    ...TASK_TYPES.map((value) => ({
      icon: TASK_TYPE_META[value].icon,
      label: TASK_TYPE_META[value].label,
      action: () => updatePage(task, { type: value }),
    })),
    { type: 'divider' },
    {
      icon: 'circle-dashed',
      label: 'Sin tipo',
      action: () => updatePage(task, { type: undefined }),
    },
  ]

  return (
    <ContextMenu
      variant="plain"
      className={classMerge(
        getToolbarTriggerClassName(),
        meta?.className ?? 'bg-primary-900 text-primary-300'
      )}
      options={options as [ContextOption, ...ContextOption[]]}
      disabled={isSaving}
    >
      <LoadingIcon
        icon={meta?.icon ?? 'circle-dashed'}
        isLoading={isSaving}
        className={getToolbarIconClassName()}
      />
      <span className={isPhone() ? 'sr-only' : undefined}>
        {meta?.label ?? 'Tipo'}
      </span>
    </ContextMenu>
  )
}

/** Dropdown that sets the task `complexity`, in hours. */
export const TaskComplexitySelect = ({ task }: { task: MarkdownPage }) => {
  const pending = usePendingUpdate(task)
  const isSaving = pending !== undefined && 'complexity' in pending
  const complexity = isSaving
    ? (pending.complexity as TaskComplexity | undefined)
    : getTaskComplexity(task)

  const options: ContextOption[] = [
    ...TASK_COMPLEXITIES.map(
      (value): ContextOption => ({
        icon: 'hourglass',
        label: formatComplexity(value),
        action: () => updatePage(task, { complexity: value }),
      })
    ),
    { type: 'divider' },
    {
      icon: 'circle-dashed',
      label: 'Sin complexity',
      action: () => updatePage(task, { complexity: undefined }),
    },
  ]

  return (
    <ContextMenu
      variant="plain"
      className={classMerge(
        getToolbarTriggerClassName(),
        complexity != null
          ? COMPLEXITY_COLOR[complexity]
          : 'bg-primary-900 text-primary-300'
      )}
      options={options as [ContextOption, ...ContextOption[]]}
      disabled={isSaving}
    >
      <LoadingIcon
        icon="hourglass"
        isLoading={isSaving}
        className={getToolbarIconClassName()}
      />
      {complexity != null ? formatComplexity(complexity) : 'Horas'}
    </ContextMenu>
  )
}
