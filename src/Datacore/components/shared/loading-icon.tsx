import type { IconName } from 'papacore'
import { classMerge } from '../../utils/classMerge'

/** Icon that turns into a spinner while something is being saved. */
export const LoadingIcon = ({
  icon,
  isLoading,
  className,
}: {
  icon: IconName
  isLoading: boolean
  className?: string
}) => (
  <dc.Icon
    icon={isLoading ? 'loader' : icon}
    className={classMerge(className, isLoading && 'animate-spin')}
  />
)
