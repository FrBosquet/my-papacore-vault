// biome-ignore-all lint/suspicious/noConsole: stories log their actions to the console
import { ContextMenu } from './context-menu'

export const ContextMenuStories = () => {
  return (
    <>
      <h2>Default:</h2>
      <div className="flex items-center gap-2">
        <ContextMenu
          options={[
            {
              icon: 'pencil',
              label: 'Rename',
              action: () => console.log('Rename'),
            },
            {
              icon: 'copy',
              label: 'Duplicate',
              action: () => console.log('Duplicate'),
            },
            { type: 'divider' },
            {
              icon: 'trash',
              label: 'Delete',
              action: () => console.log('Delete'),
            },
          ]}
        >
          <dc.Icon icon="ellipsis" />
          Actions
        </ContextMenu>
      </div>

      <h2>Plain:</h2>
      <div className="flex items-center gap-2">
        <ContextMenu
          variant="plain"
          options={[
            {
              icon: 'star',
              label: 'Favorite',
              action: () => console.log('Favorite'),
            },
          ]}
        >
          <dc.Icon icon="ellipsis-vertical" />
        </ContextMenu>
      </div>
    </>
  )
}
