import type { Link as LinkType, MarkdownPage } from '@blacksmithgu/datacore'
import {
  createFromTemplate,
  ensureFolder,
  fileExists,
  getFile,
  getLeaf,
} from '../../utils/files'
import { getFrontmatterValue } from '../../utils/markdown'
import {
  getPathFromTag,
  getTaskWeekTagFromDate,
  getWeekFromTags,
  isDiscarded,
  type WeekTag,
} from '../../utils/tasks'
import { getTodayDatetime } from '../../utils/time'
import type { ContextOption } from '../shared/context-menu'

export type TaskMenuAction =
  | 'backlog'
  | 'this-week'
  | 'ongoing'
  | 'in-review'
  | 'done'
  | 'push-forward'
  | 'discard'
  | 'restore'

/** Opens the week note, creating it from the `week` template if missing. */
export const openWeekNote = async (weekTag: WeekTag, newLeaf = false) => {
  const weekPath = getPathFromTag(weekTag)
  if (!fileExists(weekPath)) {
    await ensureFolder(weekPath)
    await createFromTemplate(weekPath, 'week')
  }
  const file = getFile(weekPath)
  if (file) getLeaf(newLeaf).openFile(file)
}

export const getTaskContextOptions = ({
  task,
  weekTag,
  updater,
  openAnnotateDialog,
  openClaude,
}: {
  task: MarkdownPage
  weekTag?: WeekTag
  updater: (action: TaskMenuAction) => void
  openAnnotateDialog: () => void
  openClaude: () => void
}): [ContextOption, ...ContextOption[]] => {
  const currentWeekTag = getWeekFromTags(task)
  const nextWeekTag = getTaskWeekTagFromDate(
    getTodayDatetime().plus({ weeks: 1 })
  )

  const options: [ContextOption, ...ContextOption[]] = [
    {
      icon: 'kanban',
      label: 'Panel Kanban',
      action: () => {
        const file = getFile('Kanban/Board.md')
        if (file) getLeaf(false).openFile(file)
      },
    },
    {
      icon: 'folder-kanban',
      label: 'Ver proyecto',
      action: () => {
        const project = getFrontmatterValue<LinkType>(task, 'parent')

        if (!project) return alert('No project found')
        const file = getFile(project.path)

        if (file) getLeaf('split').openFile(file)
      },
    },
    {
      icon: 'notebook-pen',
      label: 'Anotar',
      action: () => openAnnotateDialog(),
    },
    {
      icon: 'bot',
      label: 'Trabajar con Claude',
      action: () => openClaude(),
    },
  ]

  const weekOptions: ContextOption[] = []

  if (currentWeekTag) {
    weekOptions.push({
      icon: 'calendar',
      label: `Ver semana (${currentWeekTag})`,
      action: () => openWeekNote(currentWeekTag),
    })
  }

  if (weekTag && currentWeekTag !== weekTag) {
    weekOptions.push({
      icon: 'calendar-plus',
      label: `Añadir a esta semana (${weekTag})`,
      action: () => updater('this-week'),
    })
  }

  if (currentWeekTag !== nextWeekTag) {
    weekOptions.push({
      icon: 'calendar-plus',
      label: `Añadir a la siguiente semana (${nextWeekTag})`,
      action: () => updater('push-forward'),
    })
  }

  if (currentWeekTag) {
    weekOptions.push(
      { type: 'divider' },
      {
        icon: 'calendar-x',
        label: 'Desasignar',
        action: () => updater('backlog'),
      }
    )
  }

  if (weekOptions.length > 0) {
    options.push({ type: 'divider' }, ...weekOptions)
  }

  options.push(
    { type: 'divider' },
    isDiscarded(task)
      ? {
          icon: 'archive-restore',
          label: 'Recuperar',
          action: () => updater('restore'),
        }
      : {
          icon: 'trash',
          label: 'Descartar',
          action: () => updater('discard'),
        }
  )

  return options
}
