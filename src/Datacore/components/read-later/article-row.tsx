import type { MarkdownPage } from '@blacksmithgu/datacore'
import { usePendingUpdate } from '../../hooks/pending'
import { getFrontmatterValue } from '../../utils/markdown'
import { type PendingNote, updatePage } from '../../utils/pending'
import { getAddedDate } from '../../utils/read-later'
import { getRelativeDayLabel, getTodayDatetime } from '../../utils/time'
import { Button } from '../shared/button'
import { Link } from '../shared/link'
import { LoadingIcon } from '../shared/loading-icon'

// The widget shows five rows: its max height depends on this one
const ROW = 'flex h-8 shrink-0 items-center gap-2'

export const ArticleRow = ({ article }: { article: MarkdownPage }) => {
  const pending = usePendingUpdate(article)
  const url = getFrontmatterValue<string>(article, 'url')?.toString()
  const why = getFrontmatterValue<string>(article, 'why')?.toString()

  const titleProps = {
    variant: 'plain',
    className: 'flex-1 min-w-0 self-stretch',
    tooltip: [article.$name, why].filter(Boolean).join(' · '),
    children: <span className="min-w-0 truncate">{article.$name}</span>,
  } as const

  return (
    <div className={ROW}>
      {url ? (
        <Link {...titleProps} href={url} />
      ) : (
        <Link {...titleProps} path={article.$path} />
      )}
      <span className="shrink-0 whitespace-nowrap text-xs text-primary-400">
        {getRelativeDayLabel(getAddedDate(article).startOf('day'))}
      </span>
      <Link
        variant="plain"
        path={article.$path}
        icon="info"
        tooltip="Ver detalle"
        className="shrink-0 self-stretch px-1"
      />
      <Button
        variant="ghost"
        size="icon"
        icon="check"
        className="shrink-0"
        tooltip="Marcar como leído"
        isLoading={Boolean(pending)}
        onClick={() => updatePage(article, { read: getTodayDatetime() })}
      />
    </div>
  )
}

/** Stands for an ArticleRow while its note is being created. */
export const ArticleRowSkeleton = ({ note }: { note: PendingNote }) => (
  <div
    aria-busy="true"
    className={`${ROW} animate-pulse motion-reduce:animate-none text-primary-300`}
  >
    <span className="flex-1 min-w-0 truncate">{note.name}</span>
    <LoadingIcon icon="plus" isLoading className="size-4" />
  </div>
)
