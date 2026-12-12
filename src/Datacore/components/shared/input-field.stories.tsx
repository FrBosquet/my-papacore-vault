import { useState } from 'preact/hooks'
import { Button } from './button'
import { InputField } from './input-field'

export const InputFieldStories = () => {
  const [name, setName] = useState('')

  return (
    <div className="flex flex-col gap-4 max-w-sm">
      <h2>Basic:</h2>
      <InputField
        id="story-name"
        label="Name"
        placeholder="Type a name"
        value={name}
        onChange={(e) => setName(e.currentTarget.value)}
      />

      <h2>With help text and action:</h2>
      <InputField
        id="story-url"
        label="URL"
        helpText="Paste a link to the album"
        type="url"
        action={<Button size="sm">Fetch</Button>}
      />

      <h2>With error:</h2>
      <InputField
        id="story-year"
        label="Year"
        type="number"
        defaultValue="20x5"
        error="Not a valid year"
      />

      <h2>Disabled:</h2>
      <InputField
        id="story-disabled"
        label="Disabled"
        defaultValue="Read only"
        disabled
      />
    </div>
  )
}
