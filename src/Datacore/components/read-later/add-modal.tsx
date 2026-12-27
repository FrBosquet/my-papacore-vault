import { CreateNoteModal } from '../shared/create-note-modal'

export const AddReadLaterModal = () => (
  <CreateNoteModal
    title="Añadir a la lista de lectura"
    template="later"
    folder="Readlist"
    nameField={{ label: 'Título' }}
    fields={[
      { key: 'url', label: 'URL' },
      { key: 'why', label: 'Por qué' },
    ]}
  />
)
