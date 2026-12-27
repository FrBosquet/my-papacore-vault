import { CreateNoteModal } from '../shared/create-note-modal'

export const AddReadLaterModal = () => (
  <CreateNoteModal
    title="Add to reading list"
    template="later"
    folder="Readlist"
    nameField={{ label: 'Title' }}
    fields={[{ key: 'url' }, { key: 'why' }]}
  />
)
