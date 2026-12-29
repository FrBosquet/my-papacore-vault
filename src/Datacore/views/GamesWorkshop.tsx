import type { MarkdownPage } from '@blacksmithgu/datacore'
import type { IconName } from 'papacore'
import { GameItem } from '../components/games/game-item'
import { GameStudioModal } from '../components/games/game-studio/game-studio-modal'
import { Card } from '../components/shared/card'
import { Link } from '../components/shared/link'
import { usePendingNotes } from '../hooks/pending'
import { classMerge } from '../utils/classMerge'
import { GAMES_FOLDER } from '../utils/games'
import { LIVE_QUERY_SETTINGS } from '../utils/pending'

export const GamesWorkshop = () => {
  return (
    <article className="flex flex-col gap-4 pb-2">
      <GameStudioModal
        triggerProps={{
          label: 'Add game',
          icon: 'plus',
          size: 'sm',
        }}
      />
      <div className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(200px,1fr))]">
        <AllGamesCard />
        <CompletedGamesCard />
        <PendingGamesCard />
      </div>
      <NowPlayingGamesCard />
      <MalformedGamesCard />
    </article>
  )
}

/** Includes the games being created, and pulses until they are there. */
const GameCount = ({
  count,
  creating,
}: {
  count: number
  creating: number
}) => (
  <p
    aria-busy={creating > 0}
    className={classMerge(
      'text-[4rem] text-gray-400',
      creating > 0 && 'animate-pulse motion-reduce:animate-none'
    )}
  >
    {count + creating}
  </p>
)

const AllGamesCard = () => {
  const allGames = dc.useQuery<MarkdownPage>(
    `
    @page AND path("Gaming/Games")
  `,
    LIVE_QUERY_SETTINGS
  )

  const newGames = usePendingNotes(GAMES_FOLDER, allGames)

  return (
    <Card>
      <Link
        path="Gaming/3. All.base"
        className="flex flex-col items-center justify-center"
      >
        <GameCount count={allGames.length} creating={newGames.length} />
        <p className="text-sm text-gray-400">GAMES</p>
      </Link>
    </Card>
  )
}

const PendingGamesCard = () => {
  const allGames = dc.useQuery<MarkdownPage>(
    `
    @page AND path("Gaming/Games") AND !end AND !score
  `,
    LIVE_QUERY_SETTINGS
  )

  const newGames = usePendingNotes(GAMES_FOLDER, allGames)

  return (
    <Card>
      <Link
        path="Gaming/2. Next.base"
        className="flex flex-col items-center justify-center"
      >
        <GameCount count={allGames.length} creating={newGames.length} />
        <p className="text-sm text-gray-400">BACKLOG</p>
      </Link>
    </Card>
  )
}

const CompletedGamesCard = () => {
  const completedGames = dc.useQuery<MarkdownPage>(
    `
    @page AND path("Gaming/Games") AND end AND score AND dateformat(end, "yyyy") = "2026"
  `,
    LIVE_QUERY_SETTINGS
  )

  return (
    <Card>
      <Link
        path="Gaming/4. History.base"
        className="flex flex-col items-center justify-center"
      >
        <p className="text-[4rem] text-green-400"> {completedGames.length}</p>
        <p className="text-sm text-gray-400">THIS YEAR</p>
      </Link>
    </Card>
  )
}

const NowPlayingGamesCard = () => {
  const nowPlayingGames = dc.useQuery<MarkdownPage>(
    `
    @page AND path("Gaming/Games") AND start AND !end
  `,
    LIVE_QUERY_SETTINGS
  )

  return (
    <Card>
      <div className="grid gap-4 grid-cols-[repeat(auto-fill,minmax(200px,1fr))]">
        <Link
          path="Gaming/1. Playing.base"
          className="flex flex-col items-center justify-center"
        >
          <p className="text-[4rem] text-gray-400"> {nowPlayingGames.length}</p>
          <p className="text-sm text-gray-400">NOW PLAYING</p>
        </Link>
        <section className="md:col-span-2 flex flex-col gap-2">
          {nowPlayingGames.map((game) => (
            <GameItem key={game.$id} game={game} />
          ))}
        </section>
      </div>
    </Card>
  )
}

const MalformedGamesCard = () => {
  const malformedGames = dc.useQuery<MarkdownPage>(
    `
    @page AND path("Gaming/Games")
  `,
    LIVE_QUERY_SETTINGS
  )

  const filteredList = malformedGames.reduce<
    { game: MarkdownPage; errors: string[] }[]
  >((acc, game) => {
    const errors = []
    if (!game.value('image')) errors.push('image')
    if (!game.value('year')) errors.push('year')
    if (!game.value('released')) errors.push('released')
    if (!game.value('developer')) errors.push('developer')
    if (!game.value('editor')) errors.push('editor')
    if (!(game.value('price') !== undefined)) errors.push('price')
    if (!game.value('hltb')) errors.push('hltb')
    if (!(game.value('metacritic') !== undefined)) errors.push('metacritic')

    if (errors.length > 0) {
      acc.push({
        game,
        errors,
      })
    }

    return acc
  }, [])

  if (filteredList.length === 0) return null

  return (
    <Card>
      <h4>Games with errors ({filteredList.length})</h4>
      <section className="flex flex-col gap-2 p-2">
        {filteredList.map(({ game, errors }) => (
          <Link
            key={game.$id}
            path={game.$path}
            className="text-sm text-gray-400 flex gap-2 items-center"
          >
            <p className="flex-1">{game.$name}</p>
            <div className="text-red-400 flex gap-1">
              {errors.map((error) => (
                <ErrorIcon key={error} error={error} />
              ))}
            </div>
          </Link>
        ))}
      </section>
    </Card>
  )
}

const IconWrapper = ({
  icon,
  tooltip,
}: {
  icon: IconName
  tooltip: string
}) => {
  return (
    <button
      type="button"
      className="shadow-none p-0 cursor-pointer h-auto text-red-400"
      aria-label={tooltip}
    >
      <dc.Icon aria-label="Image" icon={icon} />
    </button>
  )
}

const ErrorIcon = ({ error }: { error: string }) => {
  switch (error) {
    case 'image':
      return (
        <IconWrapper icon="image" tooltip="This game is missing an image" />
      )
    case 'year':
      return (
        <IconWrapper icon="calendar" tooltip="This game is missing a year" />
      )
    case 'released':
      return (
        <IconWrapper
          icon="calendar-days"
          tooltip="This game is missing a release date"
        />
      )
    case 'developer':
      return (
        <IconWrapper icon="user" tooltip="This game is missing a developer" />
      )
    case 'editor':
      return (
        <IconWrapper icon="building" tooltip="This game is missing an editor" />
      )
    case 'price':
      return (
        <IconWrapper
          icon="dollar-sign"
          tooltip="This game is missing a price"
        />
      )
    case 'hltb':
      return (
        <IconWrapper icon="clock" tooltip="This game is missing a HLTB time" />
      )
    case 'metacritic':
      return (
        <IconWrapper
          icon="star"
          tooltip="This game is missing a Metacritic link"
        />
      )
  }
}
