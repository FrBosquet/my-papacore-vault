import type { IconName } from 'papacore'
import type { ComponentChildren } from 'preact'
import { useLongPress } from '../../hooks/use-long-press'
import { classMerge } from '../../utils/classMerge'
import { classVariants } from '../../utils/classVariants'
import { createFromTemplate, getFile, getLeaf } from '../../utils/files'

type Props = {
  children?: ComponentChildren
  className?: string
  wrapperClassName?: string
  icon?: IconName
  iconClassName?: string
  tooltip?: string
  variant?: Parameters<typeof getVariant>[0]
  size?: Parameters<typeof getVariant>[1]
  onLongPress?: () => void | Promise<void>
} & (
  | { path?: never; onClick?: never; href: string }
  | { path: string; onClick?: never; href?: never }
  | { path?: never; onClick: (e: MouseEvent) => void; href?: never }
) &
  (
    | {
        createIfNotExists: true
        template?: string
      }
    | {
        createIfNotExists?: false
        template?: never
      }
  )

const getVariant = classVariants({
  base: 'no-underline flex items-center gap-2',
  variants: {
    default:
      'uppercase p-0 m-0 text-sm tracking-wide font-semibold text-theme-accent hover:text-theme-contrast transition-all overflow-hidden w-full flex items-center gap-2',
    plain: 'text-primary-300 hover:text-contrast-300 hover:bg-contrast-950',
    button:
      'bg-theme-accent text-primary-950 hover:bg-theme-accent-hover tracking-wide disabled:bg-theme-accent-disabled disabled:cursor-not-allowed active:bg-white active:text-theme-disabled relative rounded-none cursor-pointer h-auto uppercase font-semibold transition-colors py-1 flex gap-2 items-center',
  },
  sizes: {
    default: '',
    lg: 'text-base',
    sm: 'px-1 text-xs',
  },
})

export const Link = ({
  path,
  href,
  children,
  onClick,
  onLongPress,
  variant,
  icon,
  className,
  iconClassName,
  tooltip,
  createIfNotExists,
  template,
  size,
}: Props) => {
  const variantValue = getVariant(variant, size)
  const {
    handlePointerDown,
    handlePointerUp,
    handlePointerLeave,
    consumeLongPress,
  } = useLongPress<HTMLAnchorElement>({ onLongPress })

  const handleClick = async (e: MouseEvent) => {
    if (consumeLongPress()) {
      e.preventDefault()
      e.stopPropagation()
      return
    }

    e.preventDefault()
    e.stopPropagation()

    if (onClick) {
      onClick(e)
      return
    }

    if (href) {
      window.open(href, '_blank')
      return
    }

    if (path) {
      let file = getFile(path)

      if (!file) {
        if (!createIfNotExists || !template) return

        await createFromTemplate(path, template)
        file = getFile(path)

        if (!file) throw new Error(`Failed to create file: ${path}`)
      }

      const isCtrlPressed = e.ctrlKey || e.metaKey
      getLeaf(isCtrlPressed).openFile(file)
    }
  }

  return (
    <a
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerLeave}
      // Same markup as dc.Link: Obsidian shows its page preview on hover for
      // `a.internal-link[data-href]`. Our classes are !important, so they win
      // over Obsidian's link styles. Clicks stay ours (stopPropagation above).
      className={classMerge(
        path ? 'internal-link' : undefined,
        variantValue,
        className
      )}
      data-href={path}
      href={path}
      rel="noopener"
      target="_blank"
      aria-label={tooltip}
    >
      {icon && <dc.Icon icon={icon} className={iconClassName} />}
      {children}
    </a>
  )
}
