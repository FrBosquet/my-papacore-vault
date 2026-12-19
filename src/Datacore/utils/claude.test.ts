import * as fs from 'node:fs'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  getClaudeEnvironments,
  getProjectEnvironment,
  removeProjectEnvironment,
  saveProjectEnvironment,
  type TaskProject,
} from './claude'

const preset = (name: string, cwd: string, kind = 'local') => ({
  id: name,
  name,
  target: { kind, cwd },
  settings: {},
})

describe('Claude environments', () => {
  let home: string
  const store = new Map<string, string>()
  const project: TaskProject = {
    path: 'Projects/Obsidian Brain.md',
    name: 'Obsidian Brain',
  }

  const writePresets = (presets: unknown[]) => {
    const dir = join(home, 'Library/Application Support/Claude')
    mkdirSync(dir, { recursive: true })
    writeFileSync(
      join(dir, 'ccd-session-presets.json'),
      JSON.stringify({ byAccount: { account: { presets } } })
    )
  }

  beforeEach(() => {
    home = mkdtempSync(join(tmpdir(), 'claude-home-'))
    store.clear()
    const modules: Record<string, unknown> = {
      fs,
      os: { homedir: () => home },
    }
    ;(globalThis as Record<string, unknown>).window = {
      require: (name: string) => modules[name],
    }
    ;(globalThis as Record<string, unknown>).localStorage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    }
  })

  afterEach(() => {
    rmSync(home, { recursive: true, force: true })
  })

  it('has none when the app has no presets file', () => {
    expect(getClaudeEnvironments()).toEqual([])
  })

  it('lists the local environments, leaving cloud ones out', () => {
    writePresets([
      preset('Proyecto papacore', '/p/papacore'),
      preset('Nube', '/x', 'cloud'),
    ])

    expect(getClaudeEnvironments()).toEqual([
      { name: 'Proyecto papacore', folder: '/p/papacore' },
    ])
  })

  it('saves the environment chosen for a project', () => {
    writePresets([preset('devaux', '/p/devaux')])

    expect(getProjectEnvironment(project)).toBe(undefined)
    saveProjectEnvironment(project, getClaudeEnvironments()[0])
    expect(getProjectEnvironment(project)).toEqual({
      name: 'devaux',
      folder: '/p/devaux',
    })
  })

  it('forgets a saved environment that no longer exists in the app', () => {
    writePresets([preset('devaux', '/p/devaux')])
    saveProjectEnvironment(project, getClaudeEnvironments()[0])

    writePresets([preset('Otro', '/p/otro')])

    expect(getProjectEnvironment(project)).toBe(undefined)
  })

  it('unlinks only the given project', () => {
    writePresets([preset('devaux', '/p/devaux')])
    const [environment] = getClaudeEnvironments()
    const other: TaskProject = { path: 'Projects/Devaux.md', name: 'Devaux' }
    saveProjectEnvironment(project, environment)
    saveProjectEnvironment(other, environment)

    expect(removeProjectEnvironment(project)).toBe('devaux')
    expect(getProjectEnvironment(project)).toBe(undefined)
    expect(getProjectEnvironment(other)).toEqual(environment)
    expect(removeProjectEnvironment(project)).toBe(undefined)
  })
})
