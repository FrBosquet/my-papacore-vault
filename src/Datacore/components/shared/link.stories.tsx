// biome-ignore-all lint/suspicious/noConsole: stories log their actions to the console
import { Link } from './link'

export const LinkStories = () => {
  return (
    <>
      <h2>Variants:</h2>
      <div className="flex flex-col gap-2">
        <Link path="Welcome.md">Default</Link>
        <Link path="Welcome.md" variant="plain">
          Plain
        </Link>
        <Link path="Welcome.md" variant="button" className="w-fit">
          Button
        </Link>
      </div>

      <h2>Sizes:</h2>
      <div className="flex flex-col gap-2">
        <Link path="Welcome.md" size="sm">
          Small
        </Link>
        <Link path="Welcome.md">Default</Link>
        <Link path="Welcome.md" size="lg">
          Large
        </Link>
      </div>

      <h2>With icon:</h2>
      <div className="flex flex-col gap-2">
        <Link path="Welcome.md" icon="file-text">
          Note with icon
        </Link>
        <Link path="Welcome.md" icon="loader" iconClassName="animate-spin">
          Spinning icon
        </Link>
      </div>

      <h2>External URL and action:</h2>
      <div className="flex flex-col gap-2">
        <Link href="https://obsidian.md" icon="external-link">
          Obsidian website
        </Link>
        <Link onClick={() => console.log('Clicked')} icon="mouse-pointer-click">
          Run an action
        </Link>
        <Link
          path="Welcome.md"
          onLongPress={() => console.log('Long press')}
          tooltip="Hold to run the long press action"
        >
          Click to open, hold for an action
        </Link>
      </div>

      <h2>Create the note if it does not exist:</h2>
      <div className="flex flex-col gap-2">
        <Link path="Papacore link story.md" createIfNotExists>
          Create an empty note
        </Link>
      </div>
    </>
  )
}
