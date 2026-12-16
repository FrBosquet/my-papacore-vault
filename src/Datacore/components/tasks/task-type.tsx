import type { MarkdownPage } from '@blacksmithgu/datacore'
import type { IconName } from 'papacore'
import { classMerge } from '../../utils/classMerge'
import { setPageFrontmatterValue } from '../../utils/markdown'
import {
  getTaskComplexity,
  getTaskType,
  TASK_COMPLEXITIES,
  TASK_TYPES,
  type TaskComplexity,
  type TaskType,
} from '../../utils/tasks'
import { ContextMenu, type ContextOption } from '../shared/context-menu'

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

const selectTriggerClassName =
  'rounded-full px-2 py-1 text-[0.75rem] font-semibold uppercase leading-none'

/** Dropdown that sets the task `type`. */
export const TaskTypeSelect = ({ task }: { task: MarkdownPage }) => {
  const type = getTaskType(task)
  const meta = type ? TASK_TYPE_META[type] : undefined

  const options: ContextOption[] = [
    ...TASK_TYPES.map((value) => ({
      icon: TASK_TYPE_META[value].icon,
      label: TASK_TYPE_META[value].label,
      action: () => setPageFrontmatterValue(task, 'type', value),
    })),
    { type: 'divider' },
    {
      icon: 'circle-dashed',
      label: 'Sin tipo',
      action: () => setPageFrontmatterValue(task, 'type', undefined),
    },
  ]

  return (
    <ContextMenu
      variant="plain"
      className={classMerge(
        selectTriggerClassName,
        meta?.className ?? 'bg-primary-900 text-primary-300'
      )}
      options={options as [ContextOption, ...ContextOption[]]}
    >
      <dc.Icon icon={meta?.icon ?? 'circle-dashed'} className="size-3" />
      {meta?.label ?? 'Tipo'}
    </ContextMenu>
  )
}

/** Dropdown that sets the task `complexity`, in hours. */
export const TaskComplexitySelect = ({ task }: { task: MarkdownPage }) => {
  const complexity = getTaskComplexity(task)

  const options: ContextOption[] = [
    ...TASK_COMPLEXITIES.map(
      (value): ContextOption => ({
        icon: 'hourglass',
        label: formatComplexity(value),
        action: () => setPageFrontmatterValue(task, 'complexity', value),
      })
    ),
    { type: 'divider' },
    {
      icon: 'circle-dashed',
      label: 'Sin complexity',
      action: () => setPageFrontmatterValue(task, 'complexity', undefined),
    },
  ]

  return (
    <ContextMenu
      variant="plain"
      className={classMerge(
        selectTriggerClassName,
        'bg-primary-900 text-primary-300'
      )}
      options={options as [ContextOption, ...ContextOption[]]}
    >
      <dc.Icon icon="hourglass" className="size-3" />
      {complexity != null ? formatComplexity(complexity) : 'Horas'}
    </ContextMenu>
  )
}
