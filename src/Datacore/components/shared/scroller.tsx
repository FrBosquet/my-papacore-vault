import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { classMerge } from '../../utils/classMerge'

type ScrollState = 'top' | 'middle' | 'bottom' | 'no-scroll'

type Props = {
  children: ComponentChildren
  /** Classes for the scrolling element: give it a height, e.g. `max-h-64` */
  className?: string
  /** Classes for the column that wraps the children, e.g. `gap-2` */
  wrapperClassName?: string
  /** Classes for both fades, e.g. `from-surface-alt` on a secondary background */
  fadeClassName?: string
}

/**
 * Vertical scroll area that fades its top and bottom edges while there is
 * more content to scroll in that direction.
 */
export const Scroller = ({
  children,
  className,
  wrapperClassName,
  fadeClassName,
}: Props) => {
  const ref = useRef<HTMLDivElement>(null)
  const [scrollState, setScrollState] = useState<ScrollState>('top')

  useEffect(() => {
    const element = ref.current
    if (!element) return

    const handleScroll = () => {
      const { scrollTop, scrollHeight, clientHeight } = element

      // If content fits within container (no scrolling needed), hide both fades
      if (scrollHeight <= clientHeight + 5) {
        setScrollState('no-scroll')
      } else if (scrollTop === 0) {
        setScrollState('top')
      } else if (scrollTop + clientHeight >= scrollHeight - 1) {
        setScrollState('bottom')
      } else {
        setScrollState('middle')
      }
    }

    element.addEventListener('scroll', handleScroll)
    // Check initial state on mount
    handleScroll()

    return () => {
      element.removeEventListener('scroll', handleScroll)
    }
  }, [])

  const fade =
    'absolute h-10 z-10 to-transparent w-full transition duration-700 pointer-events-none opacity-100 data-[hidden=true]:opacity-0 from-surface'

  return (
    <section className="relative">
      <div
        className={classMerge(fade, 'top-0 bg-linear-to-b', fadeClassName)}
        data-hidden={scrollState === 'top' || scrollState === 'no-scroll'}
      />
      <div className={classMerge('overflow-y-auto', className)} ref={ref}>
        <div className={classMerge('flex flex-col', wrapperClassName)}>
          {children}
        </div>
      </div>
      <div
        className={classMerge(fade, 'bottom-0 bg-linear-to-t', fadeClassName)}
        data-hidden={scrollState === 'bottom' || scrollState === 'no-scroll'}
      />
    </section>
  )
}
