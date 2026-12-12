import type { IconName } from 'papacore'
import type { ComponentChildren } from 'preact'
import { classMerge } from '../../utils/classMerge'
import { classVariants } from '../../utils/classVariants'

const getVariant = classVariants({
  base: 'relative rounded-none cursor-pointer h-auto uppercase font-semibold tracking-wide transition-colors py-1 flex gap-2 items-center disabled:cursor-not-allowed disabled:opacity-50',
  variants: {
    default: 'bg-accent text-on-accent hover:bg-accent-hover',
    secondary: 'bg-interactive text-fg hover:bg-interactive-hover',
    warning: 'bg-danger text-on-accent hover:bg-danger-hover',
    ghost: 'bg-transparent text-muted hover:text-fg shadow-none outline-none',
  },
  sizes: {
    default: 'px-2 text-sm',
    sm: 'px-1 text-xs',
    lg: 'px-3 text-base',
    icon: 'px-1 py-1 size-8 rounded-full text-xs aspect-square',
    'icon-xs':
      'px-1 py-1 [&_.dc-icon]:size-3 rounded-full text-xs aspect-square',
  },
})

export type Props = {
  children?: ComponentChildren
  icon?: IconName
  iconRight?: IconName
  className?: string
  onClick?: (e: MouseEvent) => void
  variant?: Parameters<typeof getVariant>[0]
  size?: Parameters<typeof getVariant>[1]
  disabled?: boolean
  tooltip?: string
  isLoading?: boolean
  type?: 'button' | 'submit' | 'reset'
  label?: string | null
  /** Extra attributes spread on the button, e.g. { 'data-id': '1' } */
  dataAttributes?: Record<string, string>
  /** Id of the form this button submits, when it lives outside of it */
  form?: string
}

export const Button = ({
  children,
  icon,
  iconRight,
  className,
  onClick,
  size,
  variant,
  disabled,
  tooltip,
  isLoading,
  type = 'button',
  label,
  dataAttributes,
  form,
}: Props) => {
  const variantValue = getVariant(variant, size)
  const calculatedClassName = classMerge(variantValue, className)

  const loaderClassname = classMerge(
    calculatedClassName,
    'absolute inset-0 flex justify-center items-center opacity-0 transition-opacity pointer-events-none duration-600',
    isLoading ? 'opacity-100' : 'opacity-0'
  )

  return (
    <button
      {...dataAttributes}
      aria-label={tooltip}
      type={type}
      className={calculatedClassName}
      disabled={disabled || isLoading}
      onClick={onClick}
      form={form}
    >
      {icon && <dc.Icon icon={icon} />}
      {label === undefined ? children : label}
      {iconRight && <dc.Icon icon={iconRight} />}
      <div className={loaderClassname}>
        <dc.Icon icon="loader" className="animate-spin" />
      </div>
    </button>
  )
}
