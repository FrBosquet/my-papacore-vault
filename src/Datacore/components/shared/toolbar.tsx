import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { classMerge } from '../../utils/classMerge'
import { isPhone } from '../../utils/platform'

// Styled in styles.css: keep those rules if you rename it
const HOST_CLASS = 'pc-toolbar-host'

type ContextProviderProps = {
  context: Record<string, unknown>
  children?: ComponentChildren
}

// Re-exposes the parent tree's context inside a separately rendered tree,
// so Datacore hooks keep working in portaled children (same trick as preact/compat).
class ContextProvider extends dc.preact.Component<ContextProviderProps> {
  getChildContext() {
    return this.props.context
  }

  render() {
    return this.props.children
  }
}

type PortalProps = {
  container: HTMLElement
  children?: ComponentChildren
}

class Portal extends dc.preact.Component<PortalProps> {
  componentDidMount() {
    this.renderIntoContainer()
  }

  componentDidUpdate() {
    this.renderIntoContainer()
  }

  componentWillUnmount() {
    dc.preact.render(null, this.props.container)
  }

  renderIntoContainer() {
    dc.preact.render(
      dc.preact.h(
        ContextProvider,
        { context: this.context },
        this.props.children
      ),
      this.props.container
    )
  }

  render() {
    return null
  }
}

// Internal Obsidian API: MarkdownView.metadataEditor is not in the public types.
// The same editor is moved between Live Preview and reading view.
type ViewWithMetadataEditor = {
  containerEl: HTMLElement
  metadataEditor?: {
    setCollapse: (collapsed: boolean, animate?: boolean) => void
  }
}

const collapseProperties = (viewContent: HTMLElement) => {
  dc.app.workspace.iterateAllLeaves((leaf: { view: unknown }) => {
    const view = leaf.view as unknown as ViewWithMetadataEditor
    if (view.containerEl.contains(viewContent)) {
      view.metadataEditor?.setCollapse(true, false)
    }
  })
}

/**
 * On phones Obsidian's header floats over the note, and the room for it (and
 * for the system status bar) is padding inside the note's scroller. The bar
 * goes in there too, so it sits below the header and scrolls with the note.
 */
const getPhoneContainer = (anchor: HTMLElement) =>
  anchor.closest<HTMLElement>('.cm-sizer') ??
  anchor.closest<HTMLElement>('.markdown-preview-view')

type HostState =
  | { kind: 'pending' }
  | { kind: 'inline' }
  | { kind: 'portal'; el: HTMLElement }

type ToolbarProps = {
  children?: ComponentChildren
  className?: string
  /** Collapse the note's properties while the toolbar is shown. Default true */
  collapseNoteProperties?: boolean
}

/**
 * Bar pinned to the top of the note's pane, above the title, that stays
 * visible while the note scrolls. On phones it scrolls with the note. Falls
 * back to rendering inline when the block is not in a note pane (embeds,
 * hover popovers, canvas...).
 *
 * Needs the `.pc-toolbar-host` rules from the template's styles.css.
 */
export const Toolbar = ({
  children,
  className,
  collapseNoteProperties = true,
}: ToolbarProps) => {
  const anchorRef = useRef<HTMLSpanElement>(null)
  const [host, setHost] = useState<HostState>({ kind: 'pending' })

  useEffect(() => {
    const anchor = anchorRef.current
    const viewContent = anchor?.closest<HTMLElement>('.view-content')

    if (!anchor || !viewContent || anchor.closest('.markdown-embed')) {
      setHost({ kind: 'inline' })
      return
    }

    // Live Preview and reading view can both mount the block: tag the host
    // with its view so CSS hides the one whose view is hidden.
    const view = anchor.closest('.markdown-reading-view') ? 'reading' : 'source'
    const el = document.createElement('div')
    el.className = HOST_CLASS
    el.dataset.view = view

    const phoneContainer = isPhone() ? getPhoneContainer(anchor) : null
    if (phoneContainer) {
      // Edge to edge: cancel the side padding of the note's scroller
      const scroller =
        phoneContainer.closest<HTMLElement>('.cm-scroller') ?? phoneContainer
      const { paddingLeft, paddingRight } = getComputedStyle(scroller)
      el.style.marginLeft = `-${paddingLeft}`
      el.style.marginRight = `-${paddingRight}`
    }
    ;(phoneContainer ?? viewContent).prepend(el)
    setHost({ kind: 'portal', el })

    if (collapseNoteProperties) collapseProperties(viewContent)

    return () => {
      el.remove()
    }
  }, [])

  const bar = (
    <menu
      className={classMerge(
        'flex justify-start gap-3 px-2 py-2 m-0 items-center w-full bg-surface border-b border-border',
        isPhone() && 'flex-wrap gap-1.5 px-4 bg-transparent border-none',
        className
      )}
    >
      {children}
    </menu>
  )

  return (
    <>
      <span ref={anchorRef} hidden />
      {host.kind === 'inline' && bar}
      {host.kind === 'portal' && <Portal container={host.el}>{bar}</Portal>}
    </>
  )
}
