import {
  createNote,
  getNotePath,
  getNoteValues,
  type NoteField,
} from '../../utils/create-note'
import { getFileName, getLeaf } from '../../utils/files'
import { trackCreation } from '../../utils/pending'
import { Button } from './button'
import { Dialog, type Props as DialogProps, useDialog } from './dialog'
import { InputField } from './input-field'

type Props = {
  title: string
  icon?: DialogProps['icon']
  /** Template name in `Templates/`, without extension */
  template: string
  /** One input per property. Those left empty keep the template's value */
  fields?: NoteField[]
  /** Changes the input for the note name, a required text by default */
  nameField?: Partial<Omit<NoteField, 'key'>>
  triggerProps?: DialogProps['triggerProps']
} & (
  | { folder: string; getPath?: never }
  | {
      /** For notes that do not live at `folder/name.md` */
      getPath: (name: string) => string | undefined
      folder?: never
    }
)

const NAME_KEY = '$name'

const Field = ({ id, field }: { id: string; field: NoteField }) => {
  const label = `${field.label ?? field.key}${field.required ? ' *' : ''}`

  if (field.type !== 'select') {
    return (
      <InputField
        id={id}
        label={label}
        type={field.type === 'list' ? 'text' : field.type}
        defaultValue={field.defaultValue}
        placeholder={field.placeholder}
        helpText={field.helpText}
        pattern={field.pattern}
      />
    )
  }

  return (
    <label htmlFor={id} className="flex flex-col gap-1 w-full">
      <span className="uppercase font-semibold text-xs text-muted">
        {label}
      </span>
      {field.helpText && (
        <span className="text-faint text-xs">{field.helpText}</span>
      )}
      <select
        id={id}
        name={id}
        // Obsidian's class for the arrow
        className="dropdown"
        defaultValue={field.defaultValue ?? ''}
      >
        {!field.required && <option value="">-</option>}
        {field.options?.map((option) => {
          const { label, value } =
            typeof option === 'string'
              ? { label: option, value: option }
              : option

          return (
            <option key={value} value={value}>
              {label}
            </option>
          )
        })}
      </select>
    </label>
  )
}

/**
 * Button that opens a form to create a note from a template, with an input per
 * property. Opens the note in a new tab once created.
 */
export const CreateNoteModal = ({
  title,
  icon,
  template,
  folder,
  getPath,
  fields = [],
  nameField,
  triggerProps,
}: Props) => {
  const { ref: dialogRef, close } = useDialog()
  const [error, setError] = dc.useState('')
  const [isLoading, setIsLoading] = dc.useState(false)

  const allFields: NoteField[] = [
    { label: 'Nombre', required: true, ...nameField, key: NAME_KEY },
    ...fields,
  ]

  // Several of these forms can share a page, so their ids need a prefix
  const getId = (key: string) => `${template}-${key}`

  const handleSubmit = async (e: Event) => {
    e.preventDefault()
    const form = e.currentTarget as HTMLFormElement
    const formData = new FormData(form)
    const getRawValue = (key: string) => String(formData.get(getId(key)) ?? '')

    const missing = allFields.find(
      ({ key, required }) => required && !getRawValue(key).trim()
    )
    if (missing) {
      setError(`${missing.label ?? missing.key} es obligatorio.`)
      return
    }

    const name = getRawValue(NAME_KEY).trim()
    const path = getPath ? getPath(name) : getNotePath(folder, name)
    if (!path) {
      setError('El nombre no tiene ningún carácter válido para un archivo.')
      return
    }

    setError('')
    setIsLoading(true)

    const values = getNoteValues(fields, getRawValue)
    const file = await trackCreation(
      { path, name: getFileName(path) ?? name, values },
      () =>
        // This dialog is still open and would cover the notice of a failure
        createNote(path, template, values).catch((error) => {
          setError(error instanceof Error ? error.message : String(error))
          return null
        })
    )

    setIsLoading(false)
    if (!file) return

    form.reset()
    close()
    getLeaf(true).openFile(file)
  }

  return (
    <Dialog
      dialogRef={dialogRef}
      title={title}
      icon={icon}
      className="overflow-y-auto"
      onOpen={() => setError('')}
      triggerProps={{
        icon: 'plus',
        size: 'icon-xs',
        tooltip: title,
        ...triggerProps,
      }}
    >
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        {allFields.map((field) => (
          <Field key={field.key} id={getId(field.key)} field={field} />
        ))}
        {error && (
          <p
            role="alert"
            className="text-error text-xs m-0 first-letter:uppercase"
          >
            {error}
          </p>
        )}
        <Button
          type="submit"
          icon="plus"
          className="self-end"
          isLoading={isLoading}
        >
          Crear
        </Button>
      </form>
    </Dialog>
  )
}
