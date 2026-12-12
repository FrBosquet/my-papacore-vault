import { ProgressBar } from './progress-bar'

export const ProgressBarStories = () => {
  return (
    <div className="flex flex-col gap-2 max-w-sm">
      <h2>Progress:</h2>
      <ProgressBar progress={0} />
      <ProgressBar progress={0.35} />
      <ProgressBar progress={1} />

      <h2>Without label:</h2>
      <ProgressBar progress={0.6} hideLabel />
    </div>
  )
}
