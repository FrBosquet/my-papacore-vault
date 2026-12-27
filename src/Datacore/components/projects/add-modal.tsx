import { CreateNoteModal } from '../shared/create-note-modal'

export const AddProjectModal = () => (
  <CreateNoteModal
    title="Add project"
    template="project"
    folder="Projects"
    fields={[
      {
        key: 'status',
        type: 'select',
        options: ['plan', 'ongoing', 'hold'],
        defaultValue: 'plan',
        required: true,
      },
      { key: 'due', type: 'date' },
      { key: 'scope', type: 'list', placeholder: 'dev, personal' },
      {
        key: 'tags',
        type: 'list',
        helpText: 'Separated by commas. New tasks of the project inherit them.',
      },
      { key: 'image', placeholder: 'Url of the cover' },
    ]}
  />
)
