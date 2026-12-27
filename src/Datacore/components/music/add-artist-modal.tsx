import { CreateNoteModal } from '../shared/create-note-modal'

export const AddArtistModal = () => (
  <CreateNoteModal
    title="Añadir artista"
    template="artist"
    folder="Music/Artists"
    triggerProps={{ icon: undefined, size: 'sm' }}
  />
)
