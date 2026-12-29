import type { MarkdownListItem, MarkdownPage } from '@blacksmithgu/datacore'
import type { DateTime } from 'luxon'
import { usePendingLogs } from '../../hooks/pending'
import { getDailyNoteDatetime } from '../../utils/files'
import { sortLogsNewestFirst } from '../../utils/logs'
import {
  cleanAnnotationFromLinks,
  getFrontmatterValue,
} from '../../utils/markdown'
import { LIVE_QUERY_SETTINGS } from '../../utils/pending'
import { LoadingIcon } from '../shared/loading-icon'
import { WidgetItem } from '../shared/widget'

export const GameItem = ({ game }: { game: MarkdownPage }) => {
  const path = game.$path

  const start = getFrontmatterValue<DateTime>(game, 'start')

  const days = start ? Math.floor(-start.diffNow().as('days')) : 0

  const annotations = dc.useQuery<MarkdownListItem>(
    `@list-item AND connected([[${path}]]) AND path("Journal")`,
    LIVE_QUERY_SETTINGS
  )
  const isLogging = usePendingLogs(path, annotations).length > 0
  const lastAnnotation = sortLogsNewestFirst(annotations)[0]

  const annotationDay = lastAnnotation
    ? getDailyNoteDatetime(lastAnnotation.$file)
    : null
  const daysSinceLastAnnotation = annotationDay
    ? Math.floor(-annotationDay.diffNow().as('days'))
    : 0

  const lastAnnotationText = lastAnnotation
    ? cleanAnnotationFromLinks(lastAnnotation?.$text ?? '')
    : 'Nunca anotado'

  const lastAnnotationLabel =
    daysSinceLastAnnotation === 0
      ? 'hoy'
      : daysSinceLastAnnotation === 1
        ? 'ayer'
        : `hace ${daysSinceLastAnnotation} dias`

  return (
    <WidgetItem key={game.$id} page={game} tooltip={lastAnnotationText}>
      <span className="normal-case text-primary-300 transition group-hover:text-primary-800">
        {game.$name}
      </span>
      <div className="flex justify-between items-center w-full tracking-normal">
        <span className="text-xs text-primary-600 normal-case flex gap-1 items-center">
          <dc.Icon className="size-3" icon="calendar-plus" /> {days} dias
        </span>
        <span className="text-xs text-primary-600 normal-case flex gap-1 items-center">
          anotado {lastAnnotationLabel}{' '}
          <LoadingIcon
            className="size-3"
            icon="notebook-pen"
            isLoading={isLogging}
          />
        </span>
      </div>
    </WidgetItem>
  )
}
