import { classMerge } from '../../utils/classMerge'

type Props = {
  /** From 0 to 1. Values outside that range are clamped */
  progress: number
  className?: string
  /** Hide the percentage at the right of the bar */
  hideLabel?: boolean
}

/**
 * Thin horizontal bar with the percentage next to it.
 */
export const ProgressBar = ({
  progress,
  className,
  hideLabel = false,
}: Props) => {
  const clamped = Math.min(
    1,
    Math.max(0, Number.isFinite(progress) ? progress : 0)
  )
  const str = `${(clamped * 100).toFixed(0)}%`

  return (
    <article
      className={classMerge(
        'w-full text-muted flex gap-2 items-center',
        className
      )}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={Math.round(clamped * 100)}
    >
      <aside className="bg-hover flex-1 h-1">
        <div className="h-full bg-accent" style={{ width: str }} />
      </aside>
      {!hideLabel && (
        <p className="text-xs font-semibold w-8 shrink-0 text-right m-0">
          {str}
        </p>
      )}
    </article>
  )
}
