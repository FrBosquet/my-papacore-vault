import { CreateNoteModal } from '../shared/create-note-modal'

export const AddChallengeModal = () => (
  <CreateNoteModal
    title="Add challenge"
    template="challenge"
    folder="Challenges"
    fields={[
      {
        key: 'category',
        type: 'select',
        options: ['learning', 'reading', 'health'],
        defaultValue: 'learning',
        required: true,
      },
      {
        key: 'start',
        type: 'date',
        helpText: 'Leave it empty to keep it as a future challenge.',
      },
      {
        key: 'target',
        placeholder: '300 pages',
        helpText: 'A number followed by its units.',
        pattern: '\\d+( .+)?',
      },
      {
        key: 'progressFn',
        label: 'Progress',
        type: 'select',
        options: [
          { label: 'Value of the last log', value: 'value' },
          { label: 'Number of logs', value: 'count' },
          { label: 'Days since the first log', value: 'days' },
        ],
        defaultValue: 'value',
        required: true,
      },
      { key: 'tags', type: 'list', placeholder: 'books, learning' },
    ]}
  />
)
