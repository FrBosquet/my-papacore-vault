import type { MarkdownPage } from '@blacksmithgu/datacore'
import { removeProjectEnvironment } from '../../utils/claude'
import { isPhone } from '../../utils/platform'
import { ContextMenu } from '../shared/context-menu'
import { Toolbar } from '../shared/toolbar'

// Obsidian exposes Notice as a global, but its types only export it.
const notify = (message: string) => {
  const { Notice } = window as unknown as {
    Notice: new (message: string) => unknown
  }
  new Notice(message)
}

/** Bar pinned to the top of a project note with the project menu. */
export const ProjectToolbar = ({ project }: { project: MarkdownPage }) => {
  const phone = isPhone()

  // The link is read on click: tasks can link the project after this renders.
  const unlinkClaude = () => {
    const removed = removeProjectEnvironment({
      path: project.$path,
      name: project.$name,
    })

    notify(
      removed
        ? `${project.$name} desvinculado de ${removed}`
        : `${project.$name} no está vinculado a ningún proyecto de Claude`
    )
  }

  return (
    <Toolbar className="justify-end" collapseNoteProperties={false}>
      <ContextMenu
        variant="plain"
        className={`flex items-center justify-center ${phone ? 'size-8' : 'size-6'}`}
        options={[
          {
            icon: 'unlink',
            label: 'Desvincular proyecto de Claude',
            action: unlinkClaude,
          },
        ]}
      >
        <dc.Icon
          icon="ellipsis-vertical"
          className={phone ? 'size-5' : 'size-4'}
        />
      </ContextMenu>
    </Toolbar>
  )
}
