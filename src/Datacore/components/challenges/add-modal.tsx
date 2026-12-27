import { CreateNoteModal } from '../shared/create-note-modal'

export const AddChallengeModal = () => (
  <CreateNoteModal
    title="Añadir reto"
    template="challenge"
    folder="Challenges"
    fields={[
      {
        key: 'category',
        label: 'Categoría',
        type: 'select',
        options: [
          { label: 'Aprendizaje', value: 'learning' },
          { label: 'Lectura', value: 'reading' },
          { label: 'Salud', value: 'health' },
        ],
        defaultValue: 'learning',
        required: true,
      },
      {
        key: 'start',
        label: 'Inicio',
        type: 'date',
        helpText: 'Déjalo vacío para guardarlo como reto futuro.',
      },
      {
        key: 'target',
        label: 'Objetivo',
        placeholder: '300 páginas',
        helpText: 'Un número seguido de sus unidades.',
        pattern: '\\d+( .+)?',
      },
      {
        key: 'progressFn',
        label: 'Progreso',
        type: 'select',
        options: [
          { label: 'Valor del último registro', value: 'value' },
          { label: 'Número de registros', value: 'count' },
          { label: 'Días desde el primer registro', value: 'days' },
        ],
        defaultValue: 'value',
        required: true,
      },
      {
        key: 'tags',
        label: 'Etiquetas',
        type: 'list',
        placeholder: 'books, learning',
        helpText: 'Separadas por comas.',
      },
    ]}
  />
)
