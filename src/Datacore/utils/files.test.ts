import { addLog, appendLogLine, sanitizeFilename } from './files'

describe('sanitizeFilename', () => {
  it('replaces colons and collapses the extra space', () => {
    expect(sanitizeFilename('Drova: Forsaken Kin')).toBe('Drova Forsaken Kin')
  })

  it('keeps apostrophes and spaces', () => {
    expect(sanitizeFilename("No Man's Sky")).toBe("No Man's Sky")
  })

  it('strips characters that cannot go in a file name', () => {
    expect(sanitizeFilename('A<B>C"D/E\\F|G?H*I#J^K[L]M{N}')).toBe(
      'A B C D E F G H I J K L M N'
    )
  })

  it('drops a trailing period', () => {
    expect(sanitizeFilename('Game.')).toBe('Game')
  })

  it('returns an empty string when nothing usable remains', () => {
    expect(sanitizeFilename('::')).toBe('')
  })
})

describe('appendLogLine', () => {
  it('adds the log as the last line', () => {
    expect(appendLogLine('# Today\n', '[[A]] [[B]]', 'first')).toBe(
      '# Today\n- [[A]] [[B]] first'
    )
  })

  it('adds a second log of the same note as a new line at the end', () => {
    const content = '- [[A]] [[B]] first\n- [[C]] other'

    expect(appendLogLine(content, '[[A]] [[B]]', 'second')).toBe(
      '- [[A]] [[B]] first\n- [[C]] other\n- [[A]] [[B]] second'
    )
  })

  it('keeps Windows line endings', () => {
    expect(appendLogLine('- [[A]] first\r\n', '[[A]]', 'second')).toBe(
      '- [[A]] first\r\n- [[A]] second'
    )
  })

  it('writes just the log when the file is empty', () => {
    expect(appendLogLine('', '[[A]]', 'first')).toBe('- [[A]] first')
  })
})

describe('addLog', () => {
  it('returns the line of the log, also when it has several', async () => {
    let content = '---\n---\n\n- one\n\n'
    dc.app.vault.getFileByPath = (() => ({})) as never
    dc.app.vault.read = (async () => content) as never
    dc.app.vault.modify = (async (_file: unknown, next: string) => {
      content = next
    }) as never

    const single = await addLog('d.md', '[[a]]', 'two')
    expect(content.split('\n')[single as number]).toBe('- [[a]] two')

    const multiline = await addLog('d.md', '[[a]]', 'three\nmore\n')
    expect(content.split('\n')[multiline as number]).toBe('- [[a]] three')
  })
})
