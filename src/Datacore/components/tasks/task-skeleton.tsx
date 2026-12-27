import type { PendingNote } from '../../utils/pending'
import { LoadingIcon } from '../shared/loading-icon'

const skeletonClassName = 'animate-pulse motion-reduce:animate-none'

const Bar = ({ className }: { className: string }) => (
  <span
    aria-hidden
    className={`block rounded-full bg-primary-700 ${className}`}
  />
)

/** Stands for a TaskRow while its note is being created. */
export const TaskRowSkeleton = ({ note }: { note: PendingNote }) => (
  <div
    aria-busy="true"
    className={`flex flex-col gap-1 px-2 py-1.5 bg-primary-950 ${skeletonClassName}`}
  >
    <div className="flex items-center justify-between gap-2 min-h-4">
      <Bar className="h-2 w-20" />
      <Bar className="h-2 w-14" />
    </div>
    <div className="flex items-center gap-2 min-w-0">
      <span className="flex size-8 shrink-0 items-center justify-center bg-primary-900 text-primary-300">
        <LoadingIcon icon="plus" isLoading className="size-4" />
      </span>
      <p className="flex-1 min-w-0 break-words text-primary-300">{note.name}</p>
    </div>
  </div>
)

/** Stands for a KanbanTaskCard while its note is being created. */
export const KanbanTaskSkeleton = ({ note }: { note: PendingNote }) => (
  <div
    aria-busy="true"
    className={`space-y-2 rounded-md bg-primary-800 p-2 ${skeletonClassName}`}
  >
    <Bar className="h-2 w-14" />
    <p className="wrap-break-word text-primary-300">{note.name}</p>
    <footer className="flex min-h-5 items-center justify-between">
      <Bar className="h-2 w-16" />
      <LoadingIcon icon="plus" isLoading className="size-3" />
    </footer>
  </div>
)
