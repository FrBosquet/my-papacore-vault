import type { MarkdownPage } from '@blacksmithgu/datacore'
import { usePendingNotes } from '../../hooks/pending'
import { LIVE_QUERY_SETTINGS } from '../../utils/pending'
import { Card } from '../shared/card'
import { Link } from '../shared/link'
import { AddChallengeModal } from './add-modal'
import { CHALLENGES_FOLDER, ChallengeItem, ChallengeSkeleton } from './card'

export const ChallengesWidget = () => {
  const ongoingChallenges = dc.useQuery<MarkdownPage>(
    `
    @page
    AND path("Challenges")
    AND start AND !end
  `,
    LIVE_QUERY_SETTINGS
  )
  // Without a start they are future challenges, which are not listed here
  const skeletons = usePendingNotes(
    CHALLENGES_FOLDER,
    ongoingChallenges
  ).filter((note) => note.values.start)

  return (
    <Card>
      <header className="flex justify-between items-center">
        <Link path="Challenges/Hub.md" icon="trophy">
          Challenges
        </Link>
        <AddChallengeModal />
      </header>
      <section className="grid xl:grid-cols-3 gap-3">
        {skeletons.map((note) => (
          <ChallengeSkeleton key={note.path} note={note} />
        ))}
        {ongoingChallenges.map((challenge) => (
          <ChallengeItem key={challenge.$id} challenge={challenge} />
        ))}
      </section>
    </Card>
  )
}
