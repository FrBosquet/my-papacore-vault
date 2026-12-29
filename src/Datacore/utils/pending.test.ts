import type { MarkdownListItem, MarkdownPage } from '@blacksmithgu/datacore'
import { DateTime } from 'luxon'
import {
  forgetIndexedNotes,
  getPendingLogs,
  getPendingNotes,
  getPendingUpdate,
  getShownValue,
  subscribeToPending,
  trackCreation,
  trackLog,
  trackUpdate,
  updatePage,
} from './pending'

const page = (path: string, mtime: number) =>
  ({ $path: path, $mtime: DateTime.fromMillis(mtime) }) as MarkdownPage

const vaultHas = (files: Record<string, number>) => {
  dc.app.vault.getFileByPath = ((path: string) =>
    path in files ? { path, stat: { mtime: files[path] } } : null) as never
}

const deferred = () => {
  let resolve = () => {}
  let reject = (_error: Error) => {}
  const promise = new Promise<void>((res, rej) => {
    resolve = res
    reject = rej
  })
  return { promise, resolve, reject }
}

const notices: string[] = []

beforeEach(() => {
  jest.useFakeTimers()
  jest.spyOn(console, 'error').mockImplementation(() => {})
  notices.length = 0
  Object.assign(globalThis, {
    papacorePendingWrites: undefined,
    window: {
      Notice: class {
        constructor(message: string) {
          notices.push(message)
        }
      },
    },
  })
})

afterEach(() => {
  jest.useRealTimers()
  jest.restoreAllMocks()
})

describe('trackUpdate', () => {
  it('is pending until the page is as recent as the write', async () => {
    vaultHas({ 'a.md': 200 })
    const write = deferred()
    const tracked = trackUpdate('a.md', { type: 'bug' }, () => write.promise)

    expect(getPendingUpdate(page('a.md', 100))).toEqual({ type: 'bug' })
    expect(getPendingUpdate(page('b.md', 100))).toBeUndefined()

    write.resolve()
    await tracked

    expect(getPendingUpdate(page('a.md', 100))).toEqual({ type: 'bug' })
    expect(getPendingUpdate(page('a.md', 200))).toBeUndefined()
  })

  it('merges the updates of a page', () => {
    trackUpdate('a.md', { type: 'bug' }, () => deferred().promise)
    trackUpdate('a.md', { complexity: 2 }, () => deferred().promise)

    expect(getPendingUpdate(page('a.md', 100))).toEqual({
      type: 'bug',
      complexity: 2,
    })
  })

  it('stops being pending and tells about it when the write fails', async () => {
    await trackUpdate('a.md', { type: 'bug' }, () =>
      Promise.reject(new Error('disk full'))
    )

    expect(getPendingUpdate(page('a.md', 100))).toBeUndefined()
    expect(notices).toEqual([expect.stringContaining('disk full')])
  })

  it('gives up when the index never catches up', async () => {
    vaultHas({ 'a.md': 200 })
    await trackUpdate('a.md', { type: 'bug' }, async () => {})

    jest.advanceTimersByTime(10_000)
    expect(getPendingUpdate(page('a.md', 100))).toBeUndefined()
  })

  it('notifies until unsubscribed', async () => {
    vaultHas({ 'a.md': 200 })
    const listener = jest.fn()
    const unsubscribe = subscribeToPending(listener)

    await trackUpdate('a.md', {}, async () => {})
    expect(listener).toHaveBeenCalledTimes(2)
    expect(listener).toHaveBeenCalledWith('a.md')

    unsubscribe()
    await trackUpdate('a.md', {}, async () => {})
    expect(listener).toHaveBeenCalledTimes(2)
  })
})

describe('getShownValue', () => {
  const album = {
    ...page('a.md', 100),
    $frontmatter: { listening: { value: '2026 May' } },
  } as unknown as MarkdownPage

  it('prefers the value being saved, also when it is being removed', () => {
    const shown = (pending?: Record<string, unknown>) =>
      getShownValue(album, pending, 'Listening')

    expect(shown()).toBe('2026 May')
    expect(shown({ 'My rating': 3 })).toBe('2026 May')
    expect(shown({ Listening: '2026 June' })).toBe('2026 June')
    expect(shown({ Listening: undefined })).toBeUndefined()
  })
})

describe('updatePage', () => {
  it('writes all the changes at once and keeps them as pending', async () => {
    vaultHas({ 'a.md': 200 })
    const frontmatter: Record<string, unknown> = { score: 70, end: 'today' }
    const processFrontMatter = jest.fn(async (_file, change) =>
      change(frontmatter)
    )
    Object.assign(dc.app, { fileManager: { processFrontMatter } })
    const note = { ...page('a.md', 100), $file: 'a.md' } as MarkdownPage

    await updatePage(note, { score: 80, end: undefined })

    expect(processFrontMatter).toHaveBeenCalledTimes(1)
    expect(frontmatter).toEqual({ score: 80 })
    expect(getPendingUpdate(note)).toEqual({
      score: 80,
      end: undefined,
    })
  })
})

describe('trackCreation', () => {
  const note = { path: 'Tasks/New.md', name: 'New', values: {} }

  it('is pending until a view has the note, under its final name', async () => {
    const tracked = trackCreation(
      note,
      async () => ({ path: 'Tasks/New 1.md', basename: 'New 1' }) as never
    )
    expect(getPendingNotes('Tasks', [])).toHaveLength(1)
    expect(getPendingNotes('Projects', [])).toHaveLength(0)

    await tracked
    expect(getPendingNotes('Tasks', [])[0].name).toBe('New 1')

    const pages = [page('Tasks/New 1.md', 100)]
    expect(getPendingNotes('Tasks', pages)).toHaveLength(0)

    forgetIndexedNotes(pages)
    expect(getPendingNotes('Tasks', [])).toHaveLength(0)
  })

  it('keeps a note that is indexed before all its values are written', () => {
    trackCreation(note, () => new Promise(() => {}))

    forgetIndexedNotes([page(note.path, 100)])
    expect(getPendingNotes('Tasks', [])).toHaveLength(1)
  })

  it('is removed when the creation fails', async () => {
    const file = await trackCreation(note, () =>
      Promise.reject(new Error('File already exists.'))
    )

    expect(file).toBeUndefined()
    expect(getPendingNotes('Tasks', [])).toHaveLength(0)
    expect(notices).toHaveLength(1)
  })
})

describe('trackLog', () => {
  const log = { path: 'a.md', file: 'Journal/2026-12-29.md', text: '12' }
  const item = (line: number) =>
    ({ $file: log.file, $line: line }) as MarkdownListItem

  it('is pending until the index reaches its line', async () => {
    const tracked = trackLog(log, async () => 5)
    expect(getPendingLogs('a.md', [item(4)])).toHaveLength(1)
    expect(getPendingLogs('b.md', [])).toHaveLength(0)

    expect(await tracked).toBe(true)
    expect(getPendingLogs('a.md', [item(4)])).toHaveLength(1)
    expect(getPendingLogs('a.md', [item(4), item(5)])).toHaveLength(0)
  })

  it('is removed when it cannot be written', async () => {
    expect(await trackLog(log, async () => undefined)).toBe(false)
    expect(getPendingLogs('a.md', [])).toHaveLength(0)
    expect(notices).toHaveLength(1)
  })

  it('works with a store created before the logs existed', () => {
    Object.assign(globalThis, {
      papacorePendingWrites: { updates: [], notes: [], listeners: new Set() },
    })
    expect(getPendingLogs('a.md', [])).toEqual([])
  })
})
