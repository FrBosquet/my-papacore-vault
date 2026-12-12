import type { IconName } from 'papacore'
import type { ComponentChildren } from 'preact'
import { useLongPress } from '../../hooks/use-long-press'
import { classMerge } from '../../utils/classMerge'
import { classVariants } from '../../utils/classVariants'
import { createFromTemplate, getFile, getLeaf } from '../../utils/files'

const getVariant = classVariants({
  base: 'no-underline flex items-center gap-2 cursor-pointer transition-colors',
  variants: {
    default:
      'uppercase p-0 m-0 text-sm tracking-wide font-semibold text-accent hover:text-link-hover overflow-hidden w-full',
    plain: 'text-muted hover:text-fg hover:bg-hover',
    button:
      'bg-accent text-on-accent hover:bg-accent-hover relative rounded-none h-auto uppercase font-semibold tracking-wide py-1 px-2 text-sm',
  },
  sizes: {
    default: '',
    lg: 'text-base',
    sm: 'px-1 text-xs',
  },
})

export type Props = {
  children?: ComponentChildren
  className?: string
  icon?: IconName
  iconClassName?: string
  tooltip?: string
  variant?: Parameters<typeof getVariant>[0]
  size?: Parameters<typeof getVariant>[1]
  onLongPress?: () => void | Promise<void>
} & (
  | {
      /** External URL, opened in the browser */
      href: string
      path?: never
      onClick?: never
    }
  | {
      /** Vault file path with extension, e.g. `Notes/Hello.md` */
      path: string
      onClick?: never
      href?: never
    }
  | { path?: never; onClick: (e: MouseEvent) => void; href?: never }
) &
  (
    | {
        /** Create the note when it does not exist yet */
        createIfNotExists: true
        /** Template name in `Templates/`, without extension. Empty note if omitted */
        template?: string
      }
    | {
        createIfNotExists?: false
        template?: never
      }
  )

/**
 * Link to a vault note, an external URL or an action.
 * Ctrl/Cmd + click opens the note in a new tab.
 */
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
    e.preventDefault()
    e.stopPropagation()

    // The click that ends a long press should not also navigate
    if (consumeLongPress()) return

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
        if (!createIfNotExists) return

        file = template
          ? await createFromTemplate(path, template)
          : await dc.app.vault.create(path, '')

        if (!file) return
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
      href={href ?? path}
      rel="noopener"
      target="_blank"
      aria-label={tooltip}
    >
      {icon && <dc.Icon icon={icon} className={iconClassName} />}
      {children}
    </a>
  )
}
