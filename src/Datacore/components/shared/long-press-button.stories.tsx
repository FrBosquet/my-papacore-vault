import { useState } from 'preact/hooks'
import { LongPressButton } from './long-press-button'

export const LongPressButtonStories = () => {
  const [last, setLast] = useState('Nothing yet')

  return (
    <>
      <h2>Click or hold:</h2>
      <div className="flex items-center gap-3">
        <LongPressButton
          ariaLabel="Click or hold"
          className="px-3 py-1 bg-interactive hover:bg-interactive-hover text-fg cursor-pointer"
          onClick={() => setLast('Click')}
          onLongPress={() => setLast('Long press')}
        >
          Click or hold me
        </LongPressButton>
        <span className="text-muted">Last action: {last}</span>
      </div>
    </>
  )
}
