import type { ComponentChildren, ComponentProps } from 'preact'
import { classMerge } from '../../utils/classMerge'

export type InputProps = ComponentProps<'input'>
export type InputOnChange = InputProps['onChange']

type Props = {
  /** Used as the input id and name */
  id: string
  label?: string
  value?: string
  defaultValue?: string
  onChange?: InputOnChange
  onFocus?: () => void
  type?: string
  /** For type="number". Defaults to "any" so decimals pass native validation. */
  step?: string
  placeholder?: string
  helpText?: string
  pattern?: string
  disabled?: boolean
  /** Error message shown under the label */
  error?: string
  /** Element shown at the right of the input, e.g. a button */
  action?: ComponentChildren
}

/**
 * Labelled text input with optional help text, error message and action.
 */
export const InputField = ({
  id,
  label,
  value,
  defaultValue,
  onChange,
  onFocus,
  type = 'text',
  step,
  placeholder,
  helpText,
  pattern,
  disabled,
  error,
  action,
}: Props) => {
  return (
    <div className={classMerge('w-full flex flex-col gap-1', disabled && 'opacity-50')}>
      <label htmlFor={id} className="flex flex-col gap-1">
        {label && <h3 className="uppercase font-semibold text-xs text-muted m-0">{label}</h3>}
        {helpText && <p className="text-faint text-xs m-0">{helpText}</p>}
        {error && (
          <div className="text-error text-xs flex items-center gap-2 my-1">
            <dc.Icon icon="alert-circle" />
            <p className="m-0">{error}</p>
          </div>
        )}
      </label>
      <div className="flex items-center gap-1">
        <input
          disabled={disabled}
          onFocus={onFocus}
          defaultValue={defaultValue}
          value={value}
          onChange={onChange}
          pattern={pattern}
          type={type}
          step={type === 'number' ? (step ?? 'any') : step}
          id={id}
          name={id}
          placeholder={placeholder}
          aria-invalid={error ? true : undefined}
          className={classMerge(
            'w-full min-w-0 flex-1',
            // Obsidian sets no height for date inputs, and iOS centers their value
            type === 'date' &&
              'h-(--input-height) [&::-webkit-date-and-time-value]:text-start'
          )}
        />
        {action}
      </div>
    </div>
  )
}
