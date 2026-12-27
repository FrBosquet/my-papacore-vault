import { CreateNoteModal } from '../shared/create-note-modal'

export const AddProjectModal = () => (
  <CreateNoteModal
    title="Añadir proyecto"
    template="project"
    folder="Projects"
    fields={[
      {
        key: 'status',
        label: 'Estado',
        type: 'select',
        options: [
          { label: 'Planificado', value: 'plan' },
          { label: 'En curso', value: 'ongoing' },
          { label: 'En pausa', value: 'hold' },
        ],
        defaultValue: 'plan',
        required: true,
      },
      { key: 'due', label: 'Fecha límite', type: 'date' },
      {
        key: 'scope',
        label: 'Ámbito',
        type: 'list',
        placeholder: 'dev, personal',
        helpText: 'Separado por comas.',
      },
      {
        key: 'tags',
        label: 'Etiquetas',
        type: 'list',
        helpText:
          'Separadas por comas. Las heredan las tareas nuevas del proyecto.',
      },
      { key: 'image', label: 'Imagen', placeholder: 'URL de la portada' },
    ]}
  />
)
