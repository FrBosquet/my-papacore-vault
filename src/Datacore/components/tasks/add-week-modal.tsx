import {
  getPathFromTag,
  getTaskWeekTagFromDate,
  getWeekTagWithOffset,
  isWeekTag,
} from '../../utils/tasks'
import { getTodayDatetime } from '../../utils/time'
import { CreateNoteModal } from '../shared/create-note-modal'

const WEEKS_AHEAD = 8

export const AddWeekModal = () => {
  const thisWeek = getTaskWeekTagFromDate(getTodayDatetime())
  const weeks = Array.from({ length: WEEKS_AHEAD + 1 }, (_, offset) =>
    getWeekTagWithOffset(thisWeek, offset)
  )

  return (
    <CreateNoteModal
      title="Añadir semana"
      template="week"
      getPath={(tag) => (isWeekTag(tag) ? getPathFromTag(tag) : undefined)}
      nameField={{
        label: 'Semana',
        type: 'select',
        options: weeks,
        defaultValue: weeks[1],
      }}
    />
  )
}
