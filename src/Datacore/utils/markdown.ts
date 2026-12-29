import type {
  FrontmatterEntry,
  Literal,
  MarkdownPage,
} from '@blacksmithgu/datacore'

/**
 * Get a frontmatter entry from a page.
 *
 * @param page - Page to get the frontmatter from
 * @param key - Key of the frontmatter
 */
export const getFrontmatter = (
  page: MarkdownPage,
  key: string
): FrontmatterEntry | undefined => {
  const frontmatter = page.$frontmatter

  if (!frontmatter) return undefined

  // Datacore stores frontmatter keys lowercased
  return frontmatter[key.toLowerCase()]
}

/** Values to write by property: undefined or empty removes the property. */
export type FrontmatterChanges = Record<
  string,
  | Literal
  | undefined
  | ((currentValue: Literal | undefined) => Literal | undefined)
>

const writeValue = (
  frontmatter: Record<string, unknown>,
  key: string,
  value: Literal | undefined
) => {
  if (!value && value !== 0 && value !== false) {
    delete frontmatter[key]
  } else if (
    typeof value === 'object' &&
    value !== null &&
    'isLuxonDatetime' in value &&
    value.isLuxonDatetime
  ) {
    frontmatter[key] = value.toISODate()
  } else {
    frontmatter[key] = value
  }
}

/**
 * Set several frontmatter values of a page in a single write, so Datacore
 * only has to index the note once.
 *
 * @param page - Page to set the frontmatter values in
 * @param changes - Values to set by key
 */
export const setPageFrontmatterValues = async (
  page: MarkdownPage,
  changes: FrontmatterChanges
) => {
  const file = dc.app.vault.getFileByPath(page.$file)

  if (!file) return

  await dc.app.fileManager.processFrontMatter(
    file,
    (frontmatter: Record<string, unknown>) => {
      for (const [key, value] of Object.entries(changes)) {
        writeValue(
          frontmatter,
          key,
          typeof value === 'function'
            ? value(frontmatter[key] as Literal | undefined)
            : value
        )
      }
    }
  )
}

/**
 * Set a frontmatter value in a page.
 *
 * @param page - Page to set the frontmatter value in
 * @param key - Key of the frontmatter
 * @param value - Value to set
 */
export const setPageFrontmatterValue = <T extends Literal>(
  page: MarkdownPage,
  key: string,
  value: T | undefined | ((currentValue: T | undefined) => T | undefined)
) => setPageFrontmatterValues(page, { [key]: value } as FrontmatterChanges)

/**
 * Get a frontmatter value from a page.
 *
 * @param page - Page to get the frontmatter from
 * @param key - Key of the frontmatter
 */
export const getFrontmatterValue = <T extends Literal>(
  page: MarkdownPage,
  key: string
): T | undefined => {
  return getFrontmatter(page, key)?.value as T
}

/**
 * Clean annotations from links.
 *
 * @param annotation - Annotation to clean
 */
export const cleanAnnotationFromLinks = (annotation: string) => {
  return annotation.replace(/\[\[.*?\]\]/g, '')
}
