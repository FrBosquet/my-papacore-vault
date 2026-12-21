import { classMerge } from '../../utils/classMerge'
import { isPhone } from '../../utils/platform'

/**
 * Size of the pills in a toolbar. A fixed height keeps buttons (which get
 * Obsidian's input height) and plain badges on one line.
 */
export const getToolbarPillClassName = () =>
  isPhone()
    ? 'h-8 px-2.5 py-0 text-[0.9rem] leading-none'
    : 'h-6 px-2 py-0 text-[0.75rem] leading-none'

/** Size of the icons inside the pills of a toolbar. */
export const getToolbarIconClassName = () => (isPhone() ? 'size-4' : 'size-3')

/** Pill that can be clicked, e.g. the trigger of a dropdown. */
export const getToolbarTriggerClassName = () =>
  classMerge(
    'rounded-full font-semibold uppercase',
    getToolbarPillClassName(),
    isPhone() && 'gap-1'
  )
