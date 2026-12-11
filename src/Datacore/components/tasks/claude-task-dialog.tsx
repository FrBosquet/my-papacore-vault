import type { MarkdownPage } from '@blacksmithgu/datacore'
import {
  getClaudeEnvironments,
  getProjectEnvironment,
  getTaskProject,
  openClaudeForTask,
  saveProjectEnvironment,
} from '../../utils/claude'
import { Button } from '../shared/button'
import { Dialog, useDialog } from '../shared/dialog'
import { ModalHeader } from '../shared/typography'

/**
 * Opens a Claude Code session for the task in its project's environment.
 * Each project's environment is saved per device; when this device has none
 * for the task's project, the dialog asks for it.
 */
export const useClaudeTask = (task: MarkdownPage) => {
  const dialog = useDialog()

  const launch = () => {
    const project = getTaskProject(task)
    if (!project) return openClaudeForTask(task)

    const environment = getProjectEnvironment(project)
    if (environment) return openClaudeForTask(task, environment)

    dialog.open()
  }

  return { launch, dialog }
}

export const ClaudeTaskDialog = ({
  task,
  dialog,
}: {
  task: MarkdownPage
  dialog: ReturnType<typeof useDialog>
}) => {
  const project = getTaskProject(task)
  const environments = getClaudeEnvironments()

  const handleSubmit = (e: Event) => {
    e.preventDefault()
    e.stopPropagation()
    if (!project) return

    const form = e.currentTarget as HTMLFormElement
    const name = String(new FormData(form).get('environment') ?? '')
    const environment = environments.find((env) => env.name === name)
    if (!environment) return

    saveProjectEnvironment(project, environment)
    dialog.close()
    openClaudeForTask(task, environment)
  }

  return (
    <Dialog dialogRef={dialog.ref} hideTrigger>
      <ModalHeader>Trabajar con Claude</ModalHeader>
      <form
        className="flex flex-col gap-3"
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
      >
        {environments.length > 0 ? (
          <>
            <p className="m-0 text-sm text-primary-300">
              ¿En qué entorno de Claude trabajas con{' '}
              <code>{project?.name}</code> en este ordenador?
            </p>
            <select name="environment">
              {environments.map((env) => (
                <option key={env.name} value={env.name}>
                  {env.name} · {env.folder}
                </option>
              ))}
            </select>
          </>
        ) : (
          <p className="m-0 text-sm text-primary-300">
            No tienes entornos locales guardados en la app de Claude. Crea uno
            para <code>{project?.name}</code> y vuelve a intentarlo.
          </p>
        )}
        <div className="flex justify-end gap-2">
          <Button
            variant="ghost"
            label="Abrir sin entorno"
            onClick={(e) => {
              e.preventDefault()
              dialog.close()
              openClaudeForTask(task)
            }}
          />
          {environments.length > 0 && (
            <Button
              type="submit"
              iconRight="arrow-right"
              label="Guardar y abrir"
            />
          )}
        </div>
      </form>
    </Dialog>
  )
}
