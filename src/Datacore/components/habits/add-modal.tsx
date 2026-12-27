import type { MarkdownPage } from '@blacksmithgu/datacore'
import { getCategoryLabel, HABITS_QUERY } from '../../utils/habits'
import { CreateNoteModal } from '../shared/create-note-modal'

export const AddHabitModal = () => {
  const categories = dc
    .useQuery<MarkdownPage>(HABITS_QUERY)
    .map((page) => page.value('category'))
    .filter((category): category is string => typeof category === 'string')

  return (
    <CreateNoteModal
      title="Añadir hábito"
      template="habit"
      folder="Habits"
      nameField={{
        // The name is the property of the daily notes that stores the habit
        // and it does not include the category, which can change
        helpText:
          'Propiedad de las notas diarias: minúsculas, números y guiones bajos, sin la categoría.',
        placeholder: 'make_bed',
        pattern: '[a-z][a-z0-9]*(_[a-z0-9]+)*',
      }}
      fields={[
        {
          key: 'label',
          label: 'Título',
          required: true,
          placeholder: 'Lectura',
        },
        {
          key: 'icon',
          label: 'Icono',
          placeholder: 'book-open',
          helpText: 'Nombre de un icono de Lucide.',
        },
        {
          key: 'category',
          label: 'Categoría',
          type: 'select',
          options: [...new Set(categories)]
            .sort()
            .map((value) => ({ label: getCategoryLabel(value), value })),
        },
        {
          key: 'skipon',
          label: 'No toca los días',
          placeholder: '6,7',
          helpText: 'Días de la semana sin este hábito, de 1 (lunes) a 7.',
          pattern: '[1-7](,[1-7])*',
        },
      ]}
    />
  )
}
