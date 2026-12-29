import type { Literal, MarkdownPage } from '@blacksmithgu/datacore'
import type { TFile } from 'obsidian'
import { getFile } from './files'
import {
  type FrontmatterChanges,
  getFrontmatterValue,
  setPageFrontmatterValues,
} from './markdown'
import { notify } from './notify'

/**
 * Writes that Datacore has not indexed yet. A change takes a moment to come
 * back from the index, so views read this to show it as in progress meanwhile.
 */

/** Values being written, by property. `undefined` removes the property. */
export type PendingValues = Record<string, unknown>

type PendingUpdate = {
  path: string
  values: PendingValues
  /** Modification time the write left in the file; missing while writing */
  mtime?: number
}

export type PendingNote = {
  path: string
  name: string
  values: PendingValues
  /** The note is in the vault with all its values, but maybe not indexed */
  isCreated: boolean
}

/**
 * For the queries of views that also write. Datacore waits 500 ms by default to
 * group the changes of the index, which is noticeable when the change is your
 * own.
 */
export const LIVE_QUERY_SETTINGS = { debounce: 100 }

type Listener = (path: string) => void

type Store = {
  updates: PendingUpdate[]
  notes: PendingNote[]
  listeners: Set<Listener>
}

/**
 * How long to wait for Datacore after a write. Past it the views go back to
 * what the index says, so nothing is left loading forever.
 */
const INDEX_TIMEOUT = 10_000

// Datacore loads its own copy of every module for each code block, so the
// state shared between blocks has to live outside of the module.
const getStore = (): Store => {
  const root = globalThis as { papacorePendingWrites?: Store }
  root.papacorePendingWrites ??= {
    updates: [],
    notes: [],
    listeners: new Set(),
  }
  return root.papacorePendingWrites
}

const emit = (path: string) => {
  for (const listener of [...getStore().listeners]) listener(path)
}

/** Calls `listener` with the path of every note whose pending state changes. */
export const subscribeToPending = (listener: Listener) => {
  const { listeners } = getStore()
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

const reportError = (path: string, error: unknown) => {
  console.error(`Could not write ${path}`, error)
  notify(
    `No se ha podido guardar ${path}: ${error instanceof Error ? error.message : error}`
  )
}

const removeUpdate = (update: PendingUpdate) => {
  const store = getStore()
  if (!store.updates.includes(update)) return
  store.updates = store.updates.filter((candidate) => candidate !== update)
  emit(update.path)
}

/**
 * Runs `write` keeping `values` as pending for the note until the index has
 * them. A failed write is reported in a notice and does not reject.
 */
export const trackUpdate = async (
  path: string,
  values: PendingValues,
  write: () => Promise<void>
) => {
  const store = getStore()
  const update: PendingUpdate = { path, values }
  store.updates = [...store.updates, update]
  emit(path)

  try {
    await write()
  } catch (error) {
    removeUpdate(update)
    reportError(path, error)
    return
  }

  const file = getFile(path)
  if (!file) {
    removeUpdate(update)
    return
  }

  update.mtime = file.stat.mtime
  setTimeout(() => removeUpdate(update), INDEX_TIMEOUT)
  emit(path)
}

/**
 * Writes the changes of a page at once, showing them as pending until Datacore
 * has indexed them.
 */
export const updatePage = (page: MarkdownPage, changes: FrontmatterChanges) => {
  const values: PendingValues = {}
  for (const [key, value] of Object.entries(changes)) {
    values[key] =
      typeof value === 'function'
        ? value(getFrontmatterValue(page, key))
        : value
  }

  return trackUpdate(page.$path, values, () =>
    setPageFrontmatterValues(page, changes)
  )
}

/**
 * The values of `page` that are still being saved, or undefined if there are
 * none. Compares with the page that is given, not with the index, so a view
 * stops loading in the same render that brings it the new values.
 */
export const getPendingUpdate = (
  page: MarkdownPage
): PendingValues | undefined => {
  const mtime = page.$mtime.toMillis()
  const updates = getStore().updates.filter(
    (update) =>
      update.path === page.$path &&
      (update.mtime === undefined || mtime < update.mtime)
  )

  if (updates.length === 0) return undefined
  return Object.assign({}, ...updates.map((update) => update.values))
}

/**
 * The value a view should show for `key`: the one being saved, if any, or the
 * one in the index. `key` has to be written as in the update.
 */
export const getShownValue = <T extends Literal>(
  page: MarkdownPage,
  pending: PendingValues | undefined,
  key: string
): T | undefined =>
  pending && key in pending
    ? (pending[key] as T | undefined)
    : getFrontmatterValue<T>(page, key)

const removeNote = (note: PendingNote) => {
  const store = getStore()
  if (!store.notes.includes(note)) return
  store.notes = store.notes.filter((candidate) => candidate !== note)
  emit(note.path)
}

/**
 * Runs `create` keeping the note as pending until a view shows the real one.
 * A failure is reported in a notice and returns undefined.
 */
export const trackCreation = async (
  { path, name, values }: Pick<PendingNote, 'path' | 'name' | 'values'>,
  create: () => Promise<TFile | null | undefined>
): Promise<TFile | undefined> => {
  const store = getStore()
  const note: PendingNote = { path, name, values, isCreated: false }
  store.notes = [...store.notes, note]
  emit(path)

  try {
    const file = await create()
    if (!file) {
      removeNote(note)
      return undefined
    }

    // The name can change, e.g. Templater numbers it when it is taken
    note.path = file.path
    note.name = file.basename
    note.isCreated = true
    setTimeout(() => removeNote(note), INDEX_TIMEOUT)
    emit(note.path)
    return file
  } catch (error) {
    removeNote(note)
    reportError(path, error)
    return undefined
  }
}

/** Notes being created in `folder` that are not among `pages` yet. */
export const getPendingNotes = (folder: string, pages: MarkdownPage[]) => {
  const inFolder = getStore().notes.filter((note) =>
    note.path.startsWith(`${folder}/`)
  )
  if (inFolder.length === 0) return inFolder

  const paths = new Set(pages.map((page) => page.$path))
  return inFolder.filter((note) => !paths.has(note.path))
}

/**
 * Forgets the created notes that are already among `pages`. Otherwise they
 * would show up as pending again if they left the view before the timeout.
 */
export const forgetIndexedNotes = (pages: MarkdownPage[]) => {
  const created = getStore().notes.filter((note) => note.isCreated)
  if (created.length === 0) return

  const paths = new Set(pages.map((page) => page.$path))
  for (const note of created) {
    if (paths.has(note.path)) removeNote(note)
  }
}
