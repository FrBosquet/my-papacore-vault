import type { Link, MarkdownPage } from '@blacksmithgu/datacore'
import { getPage } from './files'
import { getLS, setLS } from './local-storage'
import { getFrontmatterValue } from './markdown'

type NodeFs = {
  existsSync: (path: string) => boolean
  readFileSync: (path: string, encoding: 'utf8') => string
}

type ElectronShell = { openExternal: (url: string) => Promise<void> }

// Obsidian desktop exposes Node and Electron modules through window.require.
const nodeRequire = <T>(module: string): T =>
  (window as unknown as { require: (module: string) => T }).require(module)

const fs = () => nodeRequire<NodeFs>('fs')
const homedir = () => nodeRequire<{ homedir: () => string }>('os').homedir()

/** Where the Claude desktop app keeps the environments saved on this device. */
const PRESETS_PATH =
  'Library/Application Support/Claude/ccd-session-presets.json'

type Preset = { name?: string; target?: { kind?: string; cwd?: string } }
type PresetsFile = { byAccount?: Record<string, { presets?: Preset[] }> }

/** A local environment saved in the Claude desktop app. */
export type ClaudeEnvironment = { name: string; folder: string }

/** The local environments saved in the Claude desktop app on this device. */
export const getClaudeEnvironments = (): ClaudeEnvironment[] => {
  try {
    const path = `${homedir()}/${PRESETS_PATH}`
    if (!fs().existsSync(path)) return []

    const data = JSON.parse(fs().readFileSync(path, 'utf8')) as PresetsFile

    return Object.values(data.byAccount ?? {})
      .flatMap((account) => account.presets ?? [])
      .flatMap(({ name, target }) =>
        name && target?.kind === 'local' && target.cwd
          ? [{ name, folder: target.cwd }]
          : []
      )
  } catch {
    return []
  }
}

/** The environment chosen for each project on this device. Never synced. */
const getProjectEnvironments = (): Record<string, string> => {
  const raw = getLS('papacore:claude:project-environments')
  if (raw === undefined) return {}

  try {
    return JSON.parse(raw) as Record<string, string>
  } catch {
    return {}
  }
}

/** The project a task belongs to: its note's path and name. */
export type TaskProject = { path: string; name: string }

export const getTaskProject = (task: MarkdownPage): TaskProject | undefined => {
  const parent = getFrontmatterValue<Link>(task, 'parent')
  if (!parent?.path) return undefined

  const project = getPage(parent.path)
  if (!project) return undefined

  return { path: project.$path, name: project.$name }
}

/** The environment chosen for the project on this device, if it still exists. */
export const getProjectEnvironment = (project: TaskProject) => {
  const name = getProjectEnvironments()[project.path]

  return getClaudeEnvironments().find((env) => env.name === name)
}

/** Saves `environment` as the project's environment on this device. */
export const saveProjectEnvironment = (
  project: TaskProject,
  environment: ClaudeEnvironment
) => {
  setLS(
    'papacore:claude:project-environments',
    JSON.stringify({
      ...getProjectEnvironments(),
      [project.path]: environment.name,
    })
  )
}

/**
 * Forgets the project's environment on this device, so the next launch asks
 * for it again. Returns the name it had, if any.
 */
export const removeProjectEnvironment = (
  project: TaskProject
): string | undefined => {
  const { [project.path]: removed, ...rest } = getProjectEnvironments()
  if (removed === undefined) return undefined

  setLS('papacore:claude:project-environments', JSON.stringify(rest))
  return removed
}

/**
 * Opens a new Claude Code session in the desktop app with `/task <name>`
 * written in the prompt (not sent). With an environment, the prompt becomes
 * `/task <name> @<environment>`, which asks Claude to move the session to
 * that environment, and the session starts in the environment's folder.
 */
export const openClaudeForTask = (
  task: MarkdownPage,
  environment?: ClaudeEnvironment
) => {
  const prompt = environment
    ? `/task ${task.$name} @${environment.name}`
    : `/task ${task.$name}`
  const params = new URLSearchParams({ q: prompt })
  if (environment) params.set('folder', environment.folder)

  const url = `claude://code/new?${params.toString().replace(/\+/g, '%20')}`

  nodeRequire<{ shell: ElectronShell }>('electron').shell.openExternal(url)
}
