import type { ComponentChildren } from 'preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { classMerge } from '../../utils/classMerge'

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
  metadataEditor?: { setCollapse: (collapsed: boolean, animate?: boolean) => void }
}

const collapseProperties = (viewContent: HTMLElement) => {
  dc.app.workspace.iterateAllLeaves((leaf) => {
    const view = leaf.view as unknown as ViewWithMetadataEditor
    if (view.containerEl.contains(viewContent)) {
      view.metadataEditor?.setCollapse(true, false)
    }
  })
}

type HostState ={ kind: 'pending' } | { kind: 'inline' } | { kind: 'portal'; el: HTMLElement }

type ToolbarProps = {
  children?: ComponentChildren
  className?: string
}

/**
 * Bar pinned to the top of the note's pane, above the title.
 * Falls back to rendering inline when the block is not in a note pane
 * (embeds, hover popovers, canvas...).
 */
export const Toolbar = ({ children, className }: ToolbarProps) => {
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
    viewContent.prepend(el)
    setHost({ kind: 'portal', el })

    collapseProperties(viewContent)

    return () => {
      el.remove()
    }
  }, [])

  const bar = (
    <menu
      className={classMerge(
        'flex justify-start gap-3 px-2 py-2 m-0 items-center w-full bg-primary-950',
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
