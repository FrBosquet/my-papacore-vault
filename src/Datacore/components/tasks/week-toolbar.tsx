import {
  getTaskWeekTagFromDate,
  getWeekTagWithOffset,
  type WeekTag,
} from '../../utils/tasks'
import { getTodayDatetime } from '../../utils/time'
import { Button } from '../shared/button'
import { Toolbar } from '../shared/toolbar'
import { openWeekNote } from './task-context-options'

/** Names the weeks around the current one; any other week has no label. */
const getRelativeWeekLabel = (weekTag: WeekTag) => {
  const currentWeekTag = getTaskWeekTagFromDate(getTodayDatetime())

  if (weekTag === currentWeekTag) return 'Esta semana'
  if (weekTag === getWeekTagWithOffset(currentWeekTag, -1))
    return 'Semana pasada'
  if (weekTag === getWeekTagWithOffset(currentWeekTag, 1))
    return 'Siguiente semana'
  return undefined
}

/**
 * Bar pinned to the top of a week note to move to the previous and next weeks
 * (Ctrl/Cmd + click: new tab).
 */
export const WeekToolbar = ({ weekTag }: { weekTag: WeekTag }) => {
  const previousWeekTag = getWeekTagWithOffset(weekTag, -1)
  const nextWeekTag = getWeekTagWithOffset(weekTag, 1)
  const label = getRelativeWeekLabel(weekTag)

  return (
    <Toolbar className="justify-between">
      <Button
        size="sm"
        variant="ghost"
        icon="chevron-left"
        tooltip={`Ver semana anterior (${previousWeekTag})`}
        onClick={(e) => openWeekNote(previousWeekTag, e.ctrlKey || e.metaKey)}
      >
        {previousWeekTag}
      </Button>
      {label && (
        <span className="text-xs font-semibold uppercase">{label}</span>
      )}
      <Button
        size="sm"
        variant="ghost"
        iconRight="chevron-right"
        tooltip={`Ver semana siguiente (${nextWeekTag})`}
        onClick={(e) => openWeekNote(nextWeekTag, e.ctrlKey || e.metaKey)}
      >
        {nextWeekTag}
      </Button>
    </Toolbar>
  )
}
