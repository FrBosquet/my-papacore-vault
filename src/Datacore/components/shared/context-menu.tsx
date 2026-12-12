import type { IconName } from 'papacore'
import type { ComponentChildren } from 'preact'
import { useRef } from 'preact/hooks'
import { classMerge } from '../../utils/classMerge'
import { classVariants } from '../../utils/classVariants'

export type ContextOption =
  | {
      icon: IconName
      label: string
      action: () => void
    }
  | {
      type: 'divider'
    }

const getVariant = classVariants({
  base: 'appearance-none bg-transparent border-none rounded-none p-0 m-0 cursor-pointer shadow-none transition-colors flex items-center gap-2',
  variants: {
    default: 'uppercase text-sm tracking-wide font-semibold text-accent hover:text-fg',
    plain: 'text-muted hover:text-fg',
  },
  sizes: {
    default: '',
  },
})

type Props = {
  /** Content of the trigger button */
  children: ComponentChildren
  options: [ContextOption, ...ContextOption[]]
  className?: string
  variant?: Parameters<typeof getVariant>[0]
}

/**
 * Button that opens a menu of actions next to it.
 * The menu is flipped to stay inside the viewport.
 */
export const ContextMenu = ({ children, options, className, variant }: Props) => {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const mouseDownOnOverlay = useRef(false)

  const positionPanelInViewport = () => {
    const trigger = triggerRef.current
    const panel = panelRef.current
    if (!trigger || !panel) return

    const rect = trigger.getBoundingClientRect()
    const margin = 4
    const vw = window.innerWidth
    const vh = window.innerHeight
    const { width: pw, height: ph } = panel.getBoundingClientRect()

    let top = rect.bottom + margin
    let left = rect.left

    if (top + ph > vh - margin) {
      top = rect.top - ph - margin
    }
    top = Math.max(margin, Math.min(top, vh - ph - margin))

    if (left + pw > vw - margin) {
      left = rect.right - pw
    }
    left = Math.max(margin, Math.min(left, vw - pw - margin))

    panel.style.top = `${top}px`
    panel.style.left = `${left}px`
  }

  const handleTriggerClick = (e: MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()

    dialogRef.current?.showModal()
    requestAnimationFrame(() => {
      positionPanelInViewport()
    })
  }

  const handleOptionClick = (action: () => void) => {
    action()
    dialogRef.current?.close()
  }

  return (
    <div className="contents">
      <button
        ref={triggerRef}
        type="button"
        onClick={handleTriggerClick}
        className={classMerge(getVariant(variant), className)}
      >
        {children}
      </button>
      <dialog
        ref={dialogRef}
        onMouseDown={(e) => {
          mouseDownOnOverlay.current = e.target === e.currentTarget
        }}
        onClick={(e) => {
          e.stopPropagation()
          if (e.target === e.currentTarget && mouseDownOnOverlay.current) {
            e.currentTarget.close()
          }
        }}
        onKeyDown={(e) => {
          if (e.key === 'Escape') {
            e.currentTarget.close()
          }
        }}
      >
        <div
          ref={panelRef}
          className="bg-surface border border-border fixed flex flex-col shadow-2xl pointer-events-auto min-w-48 py-1 overflow-hidden"
        >
          {options.map((option, index) => {
            if ('type' in option) {
              return <div key={`divider-${index}`} className="h-px w-full my-1 bg-border" />
            }

            return (
              <button
                key={option.label}
                type="button"
                className="appearance-none shadow-none bg-transparent border-none rounded-none flex justify-start items-center gap-3 px-3 py-2 text-sm text-fg hover:bg-hover hover:text-accent cursor-pointer transition-colors w-full"
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  handleOptionClick(option.action)
                }}
              >
                <dc.Icon icon={option.icon} className="size-4" />
                <span>{option.label}</span>
              </button>
            )
          })}
        </div>
      </dialog>
    </div>
  )
}
