import { createNote, getNotePath } from '../../utils/create-note'
import { fileExists } from '../../utils/files'
import { trackCreation } from '../../utils/pending'
import {
  fetchPageTitle,
  parseWebUrl,
  READ_LATER_FOLDER,
} from '../../utils/read-later'
import { Button } from '../shared/button'
import { Dialog, useDialog } from '../shared/dialog'
import { InputField } from '../shared/input-field'

/** Wait for the address to be complete when it is typed instead of pasted. */
const TYPING_DELAY = 300

/** Form to save an article: paste its address and the title fills itself in. */
export const AddReadLaterModal = () => {
  const { ref: dialogRef, close } = useDialog()
  const [url, setUrl] = dc.useState('')
  const [title, setTitle] = dc.useState('')
  const [why, setWhy] = dc.useState('')
  const [urlError, setUrlError] = dc.useState('')
  const [titleError, setTitleError] = dc.useState('')
  const [isFetching, setIsFetching] = dc.useState(false)
  // To replace the title of a previous address, but never one that was typed
  const fetchedTitle = dc.useRef('')

  const webUrl = parseWebUrl(url)

  dc.useEffect(() => {
    if (!webUrl) return

    let isCurrent = true
    setIsFetching(true)
    setTitleError('')

    const timer = setTimeout(async () => {
      const found = await fetchPageTitle(webUrl).catch(() => undefined)
      if (!isCurrent) return

      setIsFetching(false)
      const previous = fetchedTitle.current
      fetchedTitle.current = found ?? ''
      setTitle((current) =>
        current === previous ? fetchedTitle.current : current
      )
      if (!found) setTitleError('No se ha podido leer el título, escríbelo tú.')
    }, TYPING_DELAY)

    return () => {
      isCurrent = false
      clearTimeout(timer)
      setIsFetching(false)
    }
  }, [webUrl])

  const reset = () => {
    setUrl('')
    setTitle('')
    setWhy('')
    fetchedTitle.current = ''
  }

  const handleSubmit = async (e: Event) => {
    e.preventDefault()
    setUrlError('')
    setTitleError('')

    if (!webUrl) {
      setUrlError('Pega una dirección que empiece por http.')
      return
    }

    const path = getNotePath(READ_LATER_FOLDER, title)
    if (!path) {
      setTitleError('El título es obligatorio.')
      return
    }
    if (fileExists(path)) {
      setTitleError('Ya tienes un artículo con este título.')
      return
    }

    // The list shows a skeleton of the article meanwhile
    close()

    const values = { url: webUrl, ...(why.trim() && { why: why.trim() }) }
    const file = await trackCreation({ path, name: title.trim(), values }, () =>
      createNote(path, 'later', values)
    )

    // On failure the form keeps what was typed, to try again
    if (file) reset()
  }

  return (
    <Dialog
      dialogRef={dialogRef}
      title="Añadir a la lista de lectura"
      className="overflow-y-auto"
      onOpen={() => {
        setUrlError('')
        setTitleError('')
      }}
      triggerProps={{
        icon: 'plus',
        size: 'icon-xs',
        tooltip: 'Añadir a la lista de lectura',
      }}
    >
      <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
        <InputField
          id="read-later-url"
          label="URL *"
          value={url}
          placeholder="https://"
          error={urlError}
          onChange={(e) => setUrl(e.currentTarget.value)}
        />
        <InputField
          id="read-later-title"
          label="Título *"
          value={title}
          placeholder={isFetching ? 'Buscando el título…' : undefined}
          error={titleError}
          onChange={(e) => setTitle(e.currentTarget.value)}
        />
        <InputField
          id="read-later-why"
          label="Por qué"
          value={why}
          onChange={(e) => setWhy(e.currentTarget.value)}
        />
        <Button
          type="submit"
          icon="plus"
          className="self-end"
          isLoading={isFetching && !title}
        >
          Añadir
        </Button>
      </form>
    </Dialog>
  )
}
