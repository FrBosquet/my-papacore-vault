import {
  createFromTemplate,
  ensureFolder,
  fileExists,
  getFile,
  sanitizeFilename,
} from './files'

export type FieldOption = string | { label: string; value: string }

export type NoteField = {
  /** Property of the note the value is written to */
  key: string
  /** Defaults to the key */
  label?: string
  /**
   * `list` is a comma separated text saved as a YAML list. Defaults to `text`.
   * Only input types that Obsidian styles: it leaves `url` or `week` bare.
   */
  type?: 'text' | 'number' | 'date' | 'list' | 'select'
  /** Only for `select` */
  options?: FieldOption[]
  required?: boolean
  defaultValue?: string
  placeholder?: string
  helpText?: string
  /** Regular expression the whole value has to match */
  pattern?: string
}

export type NoteValue = string | number | string[]

/** The value to save for what was typed, or undefined when it was left empty. */
export const parseFieldValue = (
  type: NoteField['type'],
  raw: string
): NoteValue | undefined => {
  const value = raw.trim()
  if (!value) return undefined

  if (type === 'number') {
    const number = Number(value)
    return Number.isNaN(number) ? undefined : number
  }

  if (type === 'list') {
    const items = value
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
    return items.length > 0 ? items : undefined
  }

  return value
}

/**
 * The properties to write in the new note. Empty fields are left out, so the
 * note keeps whatever its template has for them.
 */
export const getNoteValues = (
  fields: NoteField[],
  getRawValue: (key: string) => string
): Record<string, NoteValue> => {
  const values: Record<string, NoteValue> = {}

  for (const { key, type } of fields) {
    const value = parseFieldValue(type, getRawValue(key))
    if (value !== undefined) values[key] = value
  }

  return values
}

/** Path of the note called `name` in `folder`, or undefined if unusable. */
export const getNotePath = (folder: string, name: string) => {
  const filename = sanitizeFilename(name)
  return filename ? `${folder}/${filename}.md` : undefined
}

/**
 * Creates a note from a template of `Templates/` and writes `values` in its
 * properties. Throws if the note already exists.
 */
export const createNote = async (
  path: string,
  template: string,
  values: Record<string, NoteValue>
) => {
  if (fileExists(path)) throw new Error(`${path} ya existe.`)

  await ensureFolder(path)
  const file = await createFromTemplate(path, template)
  if (!file) return null

  if (Object.keys(values).length > 0) {
    await dc.app.fileManager.processFrontMatter(file, (frontmatter) => {
      Object.assign(frontmatter, values)
    })
  }

  return getFile(path)
}
