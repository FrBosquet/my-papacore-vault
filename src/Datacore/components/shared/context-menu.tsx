import type { IconName } from 'papacore'
import type { ComponentChildren } from 'preact'
import { useRef } from 'preact/hooks'
import { classMerge } from '../../utils/classMerge'
import { classVariants } from '../../utils/classVariants'
import { isPhone } from '../../utils/platform'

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
  /** The trigger does nothing, e.g. while the last action is being saved */
  disabled?: boolean
}

const DRAWER_ANIMATION = { duration: 200, easing: 'ease-out' }

/** How far down the drawer has to be dragged to close it, in px */
const DRAWER_CLOSE_DISTANCE = 80

/**
 * Button that opens a menu of actions next to it.
 * The menu is flipped to stay inside the viewport.
 * On phones it is a drawer from the bottom that closes by dragging it down.
 */
export const ContextMenu = ({ children, options, className, variant, disabled }: Props) => {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const mouseDownOnOverlay = useRef(false)
  const drag = useRef<{ startY: number; distance: number } | null>(null)
  const phone = isPhone()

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

    // Not the native attribute: the click would go to what is behind, e.g. a link
    if (disabled) return

    dialogRef.current?.showModal()

    if (phone) {
      const panel = panelRef.current
      if (!panel) return
      panel.style.transform = ''
      panel.animate([{ transform: 'translateY(100%)' }, { transform: 'translateY(0)' }], DRAWER_ANIMATION)
      return
    }

    requestAnimationFrame(() => {
      positionPanelInViewport()
    })
  }

  const close = () => {
    const panel = panelRef.current
    if (!phone || !panel) {
      dialogRef.current?.close()
      return
    }

    panel.animate([{ transform: 'translateY(100%)' }], DRAWER_ANIMATION).onfinish = () =>
      dialogRef.current?.close()
  }

  const handleOptionClick = (action: () => void) => {
    action()
    dialogRef.current?.close()
  }

  // Touches stop here so Obsidian doesn't take them as its own gestures
  const handleTouchStart = (e: TouchEvent) => {
    e.stopPropagation()
    // While the options are scrolled, dragging down scrolls them back
    const canDrag = (panelRef.current?.scrollTop ?? 0) <= 0
    drag.current = canDrag ? { startY: e.touches[0].clientY, distance: 0 } : null
  }

  const handleTouchMove = (e: TouchEvent) => {
    e.stopPropagation()
    if (!drag.current || !panelRef.current) return
    drag.current.distance = Math.max(0, e.touches[0].clientY - drag.current.startY)
    panelRef.current.style.transform = `translateY(${drag.current.distance}px)`
  }

  const handleTouchEnd = (e: TouchEvent) => {
    e.stopPropagation()
    const distance = drag.current?.distance ?? 0
    drag.current = null
    if (!panelRef.current || distance === 0) return

    if (distance > DRAWER_CLOSE_DISTANCE) {
      close()
      return
    }

    panelRef.current.style.transform = ''
    panelRef.current.animate(
      [{ transform: `translateY(${distance}px)` }, { transform: 'translateY(0)' }],
      DRAWER_ANIMATION
    )
  }

  const drawerProps = phone
    ? {
        onTouchStart: handleTouchStart,
        onTouchMove: handleTouchMove,
        onTouchEnd: handleTouchEnd,
        onTouchCancel: handleTouchEnd,
      }
    : {}

  return (
    <div className="contents">
      <button
        ref={triggerRef}
        type="button"
        aria-disabled={disabled}
        onClick={handleTriggerClick}
        className={classMerge(getVariant(variant), className, disabled && 'cursor-progress')}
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
            close()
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
          {...drawerProps}
          className={
            phone
              ? 'bg-surface border-t border-border fixed inset-x-0 bottom-0 flex flex-col rounded-t-2xl shadow-2xl pointer-events-auto max-h-[80vh] overflow-y-auto overscroll-contain pt-2 pb-[calc(var(--safe-area-inset-bottom,0px)+0.75rem)]'
              : 'bg-surface border border-border fixed flex flex-col shadow-2xl pointer-events-auto min-w-48 py-1 overflow-hidden'
          }
        >
          {phone && <div className="mx-auto mb-2 h-1 w-10 shrink-0 rounded-full bg-border" />}
          {options.map((option, index) => {
            if ('type' in option) {
              return <div key={`divider-${index}`} className="h-px w-full my-1 shrink-0 bg-border" />
            }

            return (
              <button
                key={option.label}
                type="button"
                className={classMerge(
                  'appearance-none shadow-none bg-transparent border-none rounded-none flex justify-start items-center gap-3 px-3 py-2 text-sm text-fg hover:bg-hover hover:text-accent cursor-pointer transition-colors w-full',
                  phone && 'h-12 shrink-0 gap-4 px-5 text-base'
                )}
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                  handleOptionClick(option.action)
                }}
              >
                <dc.Icon icon={option.icon} className={phone ? 'size-5' : 'size-4'} />
                <span>{option.label}</span>
              </button>
            )
          })}
        </div>
      </dialog>
    </div>
  )
}
