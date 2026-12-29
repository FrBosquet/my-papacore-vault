import type { MarkdownListItem } from '@blacksmithgu/datacore'
import { LogAnnotationForm } from '../components/logs/log-annotation-form'
import { ProgressBar } from '../components/logs/progress-bar'
import { Card } from '../components/shared/card'
import { Link } from '../components/shared/link'
import { LoadingIcon } from '../components/shared/loading-icon'
import { YearGraph } from '../components/yeargraph/graph'
import { usePendingLogs } from '../hooks/pending'
import { getDailyNoteDatetime } from '../utils/files'
import {
  capitalizeFirstLetter,
  cleanLogText,
  getProgress,
  getValueFromLogText,
  type ProgressFn,
  sortLogsNewestFirst,
} from '../utils/logs'
import { LIVE_QUERY_SETTINGS } from '../utils/pending'
import {
  getDailyNotePath,
  getSemanticDateOffset,
  getTodayDatetime,
} from '../utils/time'

export const Logs = () => {
  const thisFile = dc.useCurrentFile()
  const progressFn = thisFile.value('progressFn') as ProgressFn
  const progressTarget = thisFile.value('target') as string | number
  const today = getTodayDatetime()
  const todayPath = getDailyNotePath(today)

  const logs = sortLogsNewestFirst(
    dc.useQuery<MarkdownListItem>(
      `
      @list-item AND path("Journal") AND connected([[${thisFile.$path}]])
    `,
      LIVE_QUERY_SETTINGS
    )
  )
  const pendingLogs = usePendingLogs(thisFile.$path, logs)

  const firstAnnotationDate =
    logs.length > 0 ? getDailyNoteDatetime(logs[logs.length - 1].$file) : today
  const annotationCount = logs.length

  return (
    <Card>
      <Link
        icon="notebook-pen"
        path={todayPath}
        createIfNotExists
        template="daily"
      >
        Logs
      </Link>
      <YearGraph logs={logs} refDate={today} />
      <LogAnnotationForm targetPage={thisFile} />
      <section>
        {pendingLogs.map((log, index) => (
          <div
            key={`${log.file}-${log.line ?? `new-${index}`}`}
            aria-busy="true"
            className="flex gap-2 py-0.5 items-start animate-pulse motion-reduce:animate-none"
          >
            <span className="text-xs uppercase block w-16 shrink-0 p-1 text-contrast-300">
              {getSemanticDateOffset(getDailyNoteDatetime(log.file))}
            </span>
            <dc.Markdown
              className="flex-1"
              content={capitalizeFirstLetter(log.text)}
            />
            <LoadingIcon icon="loader" isLoading className="size-4 m-1" />
          </div>
        ))}
        {logs.map((l, index) => {
          const filePath = l.$file
          const datetime = getDailyNoteDatetime(filePath)

          const daysSinceStart = datetime.diff(firstAnnotationDate, 'days').days

          const text = l.$text

          const cleanedText = cleanLogText(text ?? '')
          const loggedValue = getValueFromLogText(cleanedText)

          let textWithParentLink = cleanLogText(text ?? '', thisFile.$path)

          if (loggedValue) {
            const valueAsText = loggedValue.toString()
            textWithParentLink = textWithParentLink.replace(valueAsText, '')
          }

          const { value, prevValue } =
            progressFn === 'value'
              ? getProgress({
                  logs,
                  log: l,
                  target: String(progressTarget ?? ''),
                  progressFn,
                })
              : { value: loggedValue, prevValue: undefined }

          const label = getSemanticDateOffset(datetime)

          return (
            <Link
              variant="plain"
              key={l.$id}
              path={filePath}
              className="flex gap-2 py-0.5 items-start"
            >
              <span className="text-xs uppercase block w-16 shrink-0 text-0 p-1 text-contrast-300 ">
                {label}
              </span>
              <dc.Markdown className="flex-1" content={textWithParentLink} />
              <ProgressBar
                value={value}
                prevValue={prevValue}
                progressFn={progressFn}
                progressTarget={progressTarget}
                index={annotationCount - index}
                daysPassed={daysSinceStart}
              />
            </Link>
          )
        })}
      </section>
    </Card>
  )
}
