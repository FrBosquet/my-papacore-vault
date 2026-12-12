import { Button } from './button'
import { Dialog, useDialog } from './dialog'

export const DialogStories = () => {
  const basicDialog = useDialog()
  const withIconDialog = useDialog()
  const customDialog = useDialog()
  const hiddenTriggerDialog = useDialog()

  return (
    <>
      <h2>Basic Dialog:</h2>
      <div className="flex items-center gap-2">
        <Dialog
          title="Basic Dialog"
          dialogRef={basicDialog.ref}
          triggerProps={{ variant: 'default' }}
        >
          <p>This is a basic dialog with a title.</p>
          <p>Click outside or press Escape to close.</p>
        </Dialog>
      </div>

      <h2>Dialog with Icon:</h2>
      <div className="flex items-center gap-2">
        <Dialog
          title="Settings"
          icon="settings"
          dialogRef={withIconDialog.ref}
          triggerProps={{
            variant: 'secondary',
            icon: 'settings',
            label: 'Settings',
          }}
        >
          <p>This dialog has an icon in the header.</p>
          <div className="flex flex-col gap-2 pt-2">
            <Button onClick={() => withIconDialog.close()}>
              Save Settings
            </Button>
          </div>
        </Dialog>
      </div>

      <h2>Custom Trigger Label:</h2>
      <div className="flex items-center gap-2">
        <Dialog
          title="Confirmation"
          icon="circle-alert"
          dialogRef={customDialog.ref}
          triggerProps={{
            variant: 'warning',
            label: 'Delete Item',
            icon: 'trash',
          }}
        >
          <p>Are you sure you want to delete this item?</p>
          <p className="text-error">This action cannot be undone.</p>
          <div className="flex gap-2 pt-4">
            <Button
              variant="warning"
              onClick={() => {
                customDialog.close()
                // Handle delete
              }}
            >
              Delete
            </Button>
            <Button variant="ghost" onClick={() => customDialog.close()}>
              Cancel
            </Button>
          </div>
        </Dialog>
      </div>

      <h2>Programmatic Control:</h2>
      <div className="flex items-center gap-2">
        <Button onClick={() => basicDialog.open()}>Open Basic Dialog</Button>
        <Button variant="secondary" onClick={() => withIconDialog.open()}>
          Open Settings Dialog
        </Button>
        <Button variant="ghost" onClick={() => hiddenTriggerDialog.open()}>
          Open dialog without trigger
        </Button>
        <Dialog
          title="No trigger"
          dialogRef={hiddenTriggerDialog.ref}
          hideTrigger
        >
          <p>
            This dialog has no trigger button: it is opened with
            useDialog().open.
          </p>
        </Dialog>
      </div>
    </>
  )
}
