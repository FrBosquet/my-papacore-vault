import type { MarkdownPage } from '@blacksmithgu/datacore'
import { usePendingNotes } from '../../hooks/pending'
import { getFrontmatterValue } from '../../utils/markdown'
import { LIVE_QUERY_SETTINGS } from '../../utils/pending'
import { getAddedDate, READ_LATER_FOLDER } from '../../utils/read-later'
import { Card } from '../shared/card'
import { Link } from '../shared/link'
import { Scroller } from '../shared/scroller'
import { AddReadLaterModal } from './add-modal'
import { ArticleRow, ArticleRowSkeleton } from './article-row'

const VISIBLE_ROWS = 5

export const ReadLaterWidget = () => {
  const articles = dc
    .useQuery<MarkdownPage>(
      `@page AND path("${READ_LATER_FOLDER}") AND !read`,
      LIVE_QUERY_SETTINGS
    )
    .sort((a, b) => getAddedDate(a).toMillis() - getAddedDate(b).toMillis())
  // Datacore indexes a new note before its url is written: it stays as a
  // skeleton until then, or clicking its title would not open the article
  const skeletons = usePendingNotes(
    READ_LATER_FOLDER,
    articles.filter((article) => getFrontmatterValue(article, 'url'))
  )
  const creating = new Set(skeletons.map((note) => note.path))
  const rows = articles.filter((article) => !creating.has(article.$path))
  const total = rows.length + skeletons.length

  return (
    <Card>
      <header className="flex justify-between items-center">
        <Link path="Readlist/1. Pending.base" icon="book-open">
          Lista de lectura ({total})
        </Link>
        <AddReadLaterModal />
      </header>
      {total > 0 ? (
        <Scroller
          // It only measures itself on mount, to know if it has to fade
          key={String(total > VISIBLE_ROWS)}
          // Five rows of h-8
          className="max-h-40"
        >
          {skeletons.map((note) => (
            <ArticleRowSkeleton key={note.path} note={note} />
          ))}
          {rows.map((article) => (
            <ArticleRow key={article.$id} article={article} />
          ))}
        </Scroller>
      ) : (
        <p className="m-0 text-sm text-primary-400">
          No tienes nada pendiente de leer.
        </p>
      )}
    </Card>
  )
}
