import type { MarkdownPage } from '@blacksmithgu/datacore'
import type { DateTime } from 'luxon'
import { getFrontmatterValue } from '../../utils/markdown'
import { isCarryoverTag } from '../../utils/tasks'
import { LogAnnotationForm } from '../logs/log-annotation-form'
import { Dialog, useDialog } from '../shared/dialog'
import { Toolbar } from '../shared/toolbar'
import { ModalHeader } from '../shared/typography'
import { ClaudeTaskDialog, useClaudeTask } from './claude-task-dialog'
import {
  Badge,
  DueBadge,
  ProjectBadge,
  TaskTimeline,
  useTaskProject,
  useTaskUpdater,
  WeekBadge,
} from './task-row'
import { TaskComplexitySelect, TaskTypeSelect } from './task-type'

// Same size as the type and complexity dropdowns.
const toolbarBadgeClassName = 'text-[0.75rem] px-2 py-1'

/**
 * Bar pinned to the top of a task note: week menu, status timeline,
 * type and complexity dropdowns, project and due date.
 */
export const TaskToolbar = ({ task }: { task: MarkdownPage }) => {
  const { ref: dialogRef, open: openAnnotateDialog, close } = useDialog()
  const claude = useClaudeTask(task)
  const project = useTaskProject(task)
  const { update, targetWeekTag } = useTaskUpdater(task)

  const due = getFrontmatterValue<DateTime>(task, 'due')
  const done = getFrontmatterValue<DateTime>(task, 'done')
  const tags = getFrontmatterValue<string[]>(task, 'tags')
  const carryoverCount = tags?.filter((tag) => isCarryoverTag(tag)).length ?? 0

  return (
    <>
      <Toolbar>
        <WeekBadge
          task={task}
          weekTag={targetWeekTag}
          updater={update}
          openAnnotateDialog={openAnnotateDialog}
          openClaude={claude.launch}
        />
        <TaskTimeline task={task} />
        <TaskTypeSelect task={task} />
        <TaskComplexitySelect task={task} />
        {carryoverCount > 0 && (
          <Badge
            className={`bg-red-600 text-red-100 ${toolbarBadgeClassName}`}
            tooltip={`${carryoverCount} carryover${carryoverCount > 1 ? 's' : ''}`}
          >
            +{carryoverCount} semanas
          </Badge>
        )}
        <div className="flex-1" />
        {project && (
          <ProjectBadge project={project} className={toolbarBadgeClassName} />
        )}
        {!done && <DueBadge due={due} className={toolbarBadgeClassName} />}
      </Toolbar>
      <Dialog dialogRef={dialogRef} hideTrigger>
        <ModalHeader>{task.$name}</ModalHeader>
        <LogAnnotationForm targetPage={task} onSubmit={close} />
      </Dialog>
      <ClaudeTaskDialog task={task} dialog={claude.dialog} />
    </>
  )
}
