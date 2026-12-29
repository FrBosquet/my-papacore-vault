import type { PaneType } from 'obsidian'
import { ContentTransformer } from './ContentTransformer'
import { processFileCommands } from './templater'
import { fromStringToDatetime } from './time'

export const getPage = (path: string) => {
  return dc.api.page(path)
}

export const cleanPath = (path: string) => {
  // if path ends with md, return path
  if (path.endsWith('.md')) return path

  // if path ends with .base, return path
  if (path.endsWith('.base')) return path

  // otherwise, return path + .base
  return `${path}.md`
}

export const trimExtension = (path: string) => {
  // if path ends with md, return path without md
  if (path.endsWith('.md')) return path.slice(0, -3)

  // if path ends with .base, return path without .base
  if (path.endsWith('.base')) return path.slice(0, -5)

  // otherwise, return path
  return path
}

/**
 * Receives a daily note path in the format `Journal/YYYY-MM-DD.md`
 * and returns a coerced datetime
 *
 * @param path
 */
export const getDailyNoteDatetime = (path: string) => {
  const dateStr = trimExtension(path).split('/').pop() as string

  // `Journal/YYYY-MM-DD.md` is already an ISO date; interpret it as midnight
  // in the user's local timezone (not UTC).
  const date = fromStringToDatetime(dateStr)

  return date
}

export const getResourcePath = (pathInVault: string) => {
  return dc.app.vault.adapter.getResourcePath(pathInVault)
}

export const getFileName = (path: string) => {
  const filename = path.split('/').pop()
  const extensionIndex = filename?.lastIndexOf('.')

  return extensionIndex !== -1 ? filename?.slice(0, extensionIndex) : filename
}

const getTemplateContent = async (templateName: string) => {
  try {
    const templateFile = dc.app.vault.getFileByPath(
      `Templates/${templateName}.md`
    )

    if (templateFile) {
      return await dc.app.vault.read(templateFile)
    }
  } catch (error) {
    alert(
      `Error getting template: ${error instanceof Error ? error.message : error}`
    )
  }
  return null
}

/**
 * Creates the folder of `path` when missing: vault.create needs it to exist.
 * Only for paths with a sanitized name, or a `/` in it would become a folder.
 */
export const ensureFolder = async (path: string) => {
  const folder = path.split('/').slice(0, -1).join('/')
  if (folder && !dc.app.vault.getFolderByPath(folder)) {
    await dc.app.vault.createFolder(folder)
  }
}

export const createFromTemplate = async (
  targetPath: string,
  templatePath: string,
  transformer?: (content: ContentTransformer) => ContentTransformer
) => {
  const templateContent = await getTemplateContent(templatePath)

  if (templateContent !== null) {
    const content = transformer
      ? transformer(new ContentTransformer(templateContent)).toString()
      : templateContent

    const created = await dc.app.vault.create(targetPath, content)
    const file = created ?? getFile(targetPath)

    // vault.create copies the template as-is. Run Templater so commands like
    // <% tp.file.creation_date() %> resolve against the new file.
    if (file && content.includes('<%')) {
      await processFileCommands(file)
    }

    return file
  } else {
    alert(
      `El contenido de la plantilla es nulo. Comprueba la plantilla ${templatePath}.`
    )
    return null
  }
}

export const getLeaf = (newLeaf: PaneType | boolean) => {
  return dc.app.workspace.getLeaf(newLeaf)
}

export const getFile = (path: string) => {
  return dc.app.vault.getFileByPath(path)
}

export const trashPage = async (path: string) => {
  const file = getFile(path)
  if (!file) return

  await dc.app.fileManager.trashFile(file)
}

export const fileExists = (path: string) => {
  return getFile(path) !== null
}

export const writeAtTheEndOfTheFile = async (path: string, content: string) => {
  const file = getFile(path)
  if (file) {
    const fileContent = await dc.app.vault.read(file)
    const newContent = `${fileContent}\n${content}`
    await dc.app.vault.modify(file, newContent)
  }
}

/**
 * Returns `content` with a new log line `- <connector> <text>` added at the
 * end. Every log is its own line, so a note can be logged several times on the
 * same day; the order of the lines is the order in which they were logged.
 */
export const appendLogLine = (
  content: string,
  connector: string,
  text: string
): string => {
  const eol = content.includes('\r\n') ? '\r\n' : '\n'
  const newLine = ['-', connector.trim(), text.trim()].filter(Boolean).join(' ')
  const trimmedContent = content.trimEnd()

  return trimmedContent.length === 0
    ? newLine
    : `${trimmedContent}${eol}${newLine}`
}

/**
 * Adds a log line at the end of the file. A connector is just the links that
 * tie the log to its notes, e.g. `[[Project]] [[Task]]`, so the log ends up
 * as `- [[Project]] [[Task]] text`.
 *
 * @param path - The path of the daily note.
 * @param connector - The links that identify the log.
 * @param text - The content of the log.
 * @returns The line of the log, counting from 0 like Datacore's `$line`.
 */
export const addLog = async (path: string, connector: string, text: string) => {
  const file = getFile(path)
  if (!file) return

  const fileContent = await dc.app.vault.read(file)
  const newContent = appendLogLine(fileContent, connector, text)
  await dc.app.vault.modify(file, newContent)

  const countLines = (content: string) => content.split('\n').length
  return countLines(newContent) - countLines(text.trim())
}

/** Windows-forbidden, macOS `:` (legacy/cross-sync), control chars, Obsidian wikilink hazards. */
export const INVALID_FILENAME_CHARS = /[<>:"/\\|?*#^[\]{}]|\p{Cc}/u

/** Windows: names cannot end with a space or period. */
export const INVALID_FILENAME_TRAILING = /[.\s]$/

/** Windows reserved device names (case-insensitive, optional extension). */
export const INVALID_FILENAME_RESERVED =
  /^(con|prn|aux|nul|com[1-9]|lpt[1-9])($|\.)/i

export const isInvalidFilename = (name: string): boolean => {
  const trimmed = name.trim()
  if (trimmed === '') return false
  return (
    INVALID_FILENAME_CHARS.test(name) ||
    INVALID_FILENAME_TRAILING.test(name) ||
    INVALID_FILENAME_RESERVED.test(trimmed)
  )
}

/**
 * Turns a title into a vault-safe file name.
 * Characters forbidden on Windows, macOS, or in wikilinks are replaced with spaces.
 * Apostrophes and inner periods are kept.
 */
export const sanitizeFilename = (name: string): string => {
  const cleaned = name
    .replace(new RegExp(INVALID_FILENAME_CHARS.source, 'gu'), ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.\s]+$/g, '')

  if (!cleaned) return ''
  if (INVALID_FILENAME_RESERVED.test(cleaned)) return `${cleaned}-`
  return cleaned
}
