import type { Literal, MarkdownPage } from '@blacksmithgu/datacore'
import { useEffect, useState } from 'preact/hooks'
import { setPageFrontmatterValue } from '../utils/markdown'

type SetValue<T> = (
  value: T | undefined | ((currentValue: T | undefined) => T | undefined)
) => Promise<void>

/**
 * Like useState, but the value lives in a frontmatter property of a note.
 * Setting the default value (or undefined) removes the property.
 *
 * @returns [value, setValue, isLoading] — isLoading stays true until Datacore
 * has indexed the new value.
 */
export const useFileFrontmatterState = <T extends Literal>(
  path: string,
  key: string,
  defaultValue?: T
) => {
  const [isLoading, setIsLoading] = useState(false)
  const page = dc.useFile(path) as MarkdownPage | undefined

  // Datacore stores frontmatter keys lowercased
  const currentValue =
    (page?.$frontmatter?.[key.toLowerCase()]?.value as T | undefined) ??
    defaultValue

  const setValue: SetValue<T> = async (value) => {
    if (!page) return

    const nextValue =
      typeof value === 'function'
        ? (value as (currentValue: T | undefined) => T | undefined)(
            currentValue
          )
        : value

    // Nothing will change in the index, so there is nothing to wait for
    if (nextValue === currentValue) return

    setIsLoading(true)
    try {
      await setPageFrontmatterValue(
        page,
        key,
        nextValue === defaultValue ? undefined : nextValue
      )
    } catch (error) {
      setIsLoading(false)
      throw error
    }
  }

  useEffect(() => {
    setIsLoading(false)
  }, [currentValue])

  return [currentValue, setValue, isLoading] as const
}

/** useFileFrontmatterState bound to the note that renders the view */
export const useFrontmatterState = <T extends Literal>(
  key: string,
  defaultValue?: T
) => {
  const thisFile = dc.useCurrentFile()

  return useFileFrontmatterState<T>(thisFile.$path, key, defaultValue)
}
