import { Scroller } from './scroller'

const items = Array.from({ length: 20 }, (_, i) => `Item ${i + 1}`)

export const ScrollerStories = () => {
  return (
    <>
      <h2>Long content (scroll to see the fades):</h2>
      <Scroller className="max-h-48" wrapperClassName="gap-1">
        {items.map((item) => (
          <p key={item} className="m-0">
            {item}
          </p>
        ))}
      </Scroller>

      <h2>Content that fits (no fades):</h2>
      <Scroller className="max-h-48" wrapperClassName="gap-1">
        <p className="m-0">Only one item</p>
      </Scroller>
    </>
  )
}
