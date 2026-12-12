import type { ComponentChildren, JSX } from 'preact'
import { useLongPress } from '../../hooks/use-long-press'

type Props = {
  /** Accessible name, needed when the button only has an icon */
  ariaLabel: string
  className?: string
  disabled?: boolean
  /** Milliseconds the pointer must stay down. Default 500 */
  delay?: number
  /** Extra attributes spread on the button, e.g. { 'data-done': 'true' } to style a state */
  dataAttributes?: Record<string, string>
  onClick: () => void | Promise<void>
  onLongPress: () => void | Promise<void>
  children: ComponentChildren
}

/**
 * Unstyled button with two actions: a click, and a long press that does not
 * also trigger the click.
 */
export const LongPressButton = ({
  ariaLabel,
  className,
  disabled,
  delay,
  dataAttributes,
  onClick,
  onLongPress,
  children,
}: Props) => {
  const {
    handlePointerDown,
    handlePointerUp: clearLongPress,
    handlePointerLeave,
    consumeLongPress,
  } = useLongPress<HTMLButtonElement>({ onLongPress, delay })

  const handlePointerUp: JSX.PointerEventHandler<HTMLButtonElement> = async (
    event
  ) => {
    clearLongPress(event)

    if (!consumeLongPress()) {
      await onClick()
    }
  }

  return (
    <button
      {...dataAttributes}
      aria-label={ariaLabel}
      type="button"
      disabled={disabled}
      className={className}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerLeave}
    >
      {children}
    </button>
  )
}
