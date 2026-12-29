import type { MarkdownPage } from '@blacksmithgu/datacore'
import type { DateTime } from 'luxon'
import {
  CHALLENGES_FOLDER,
  ChallengeItem,
  ChallengeSkeleton,
} from '../components/challenges/card'
import { Card } from '../components/shared/card'
import { Scroller } from '../components/shared/scroller'
import { usePendingNotes } from '../hooks/pending'
import { LIVE_QUERY_SETTINGS } from '../utils/pending'

export const ChallengesHub = () => {
  const ongoingChallenges = dc.useQuery<MarkdownPage>(
    `
    @page
    AND path("Challenges")
    AND start AND !end
  `,
    LIVE_QUERY_SETTINGS
  )

  const futureChallenges = dc.useQuery<MarkdownPage>(
    `
    @page
    AND path("Challenges")
    AND !start AND !end
  `,
    LIVE_QUERY_SETTINGS
  )

  const completedChallenges = dc
    .useQuery<MarkdownPage>(
      `
    @page
    AND path("Challenges")
    AND end
  `,
      LIVE_QUERY_SETTINGS
    )
    .sort(
      (a, b) =>
        ((b.value('end') as DateTime)?.toMillis() ?? 0) -
        ((a.value('end') as DateTime)?.toMillis() ?? 0)
    )

  const newChallenges = usePendingNotes(CHALLENGES_FOLDER, [
    ...ongoingChallenges,
    ...futureChallenges,
    ...completedChallenges,
  ])
  const newOngoing = newChallenges.filter((note) => note.values.start)
  const newFuture = newChallenges.filter((note) => !note.values.start)

  return (
    <div className="flex flex-col gap-3">
      <Card>
        <header className="flex items-center gap-2 text-green-400">
          <dc.Icon icon="trophy" />
          <h3 className="font-semibold uppercase tracking-wide p-0 m-0">
            Ongoing Challenges ({ongoingChallenges.length + newOngoing.length})
          </h3>
        </header>
        <section className="grid xl:grid-cols-3 gap-2">
          {newOngoing.map((note) => (
            <ChallengeSkeleton key={note.path} note={note} />
          ))}
          {ongoingChallenges.map((challenge) => (
            <ChallengeItem key={challenge.$id} challenge={challenge} />
          ))}
        </section>
      </Card>
      <Card>
        <header className="flex items-center gap-2 text-green-400">
          <dc.Icon icon="trophy" />
          <h3 className="font-semibold uppercase tracking-wide p-0 m-0">
            Future Challenges ({futureChallenges.length + newFuture.length})
          </h3>
        </header>
        <section className="grid xl:grid-cols-3 gap-2">
          {newFuture.map((note) => (
            <ChallengeSkeleton key={note.path} note={note} />
          ))}
          {futureChallenges.map((challenge) => (
            <ChallengeItem key={challenge.$id} challenge={challenge} />
          ))}
        </section>
      </Card>
      <Card>
        <header className="flex items-center gap-2 text-green-400">
          <dc.Icon icon="trophy" />
          <h3 className="font-semibold uppercase tracking-wide p-0 m-0">
            Completed Challenges ({completedChallenges.length})
          </h3>
        </header>
        <Scroller
          className="h-[300px]"
          wrapperClassName="grid xl:grid-cols-3 gap-2"
        >
          {completedChallenges.map((challenge) => (
            <ChallengeItem key={challenge.$id} challenge={challenge} />
          ))}
        </Scroller>
      </Card>
    </div>
  )
}
