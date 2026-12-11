import type { JSX } from 'preact'
import { useRef } from 'preact/hooks'

type UseLongPressOptions = {
  onLongPress?: () => void | Promise<void>
  /** Milliseconds the pointer must stay down. Default 500 */
  delay?: number
}

/**
 * Detect a long press on an element.
 * Spread the handlers on the element and call consumeLongPress() in your
 * click handler: it returns true (once) when the click ended a long press,
 * so you can skip the regular click action.
 */
export const useLongPress = <TElement extends HTMLElement>({
  onLongPress,
  delay = 500,
}: UseLongPressOptions) => {
  const timerRef = useRef<number | null>(null)
  const longPressFiredRef = useRef(false)

  const clearTimer = () => {
    if (timerRef.current != null) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  const handlePointerDown: JSX.PointerEventHandler<TElement> = () => {
    if (!onLongPress) return

    longPressFiredRef.current = false
    timerRef.current = window.setTimeout(async () => {
      longPressFiredRef.current = true
      await onLongPress()
    }, delay)
  }

  const handlePointerUp: JSX.PointerEventHandler<TElement> = () => {
    clearTimer()
  }

  const handlePointerLeave: JSX.PointerEventHandler<TElement> = () => {
    clearTimer()
  }

  const consumeLongPress = () => {
    if (!longPressFiredRef.current) return false

    longPressFiredRef.current = false
    return true
  }

  return {
    handlePointerDown,
    handlePointerUp,
    handlePointerLeave,
    consumeLongPress,
  }
}
