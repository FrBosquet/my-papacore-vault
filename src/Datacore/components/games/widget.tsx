import type { MarkdownPage } from '@blacksmithgu/datacore'
import { LIVE_QUERY_SETTINGS } from '../../utils/pending'
import { Card } from '../shared/card'
import { Link } from '../shared/link'
import { Scroller } from '../shared/scroller'
import { GameItem } from './game-item'
import { GameStudioModal } from './game-studio/game-studio-modal'

export const GameWidget = () => {
  const games = dc.useQuery<MarkdownPage>(
    `@page AND path("Gaming/Games") AND start AND !end`,
    LIVE_QUERY_SETTINGS
  )

  return (
    <Card>
      <header className="flex justify-between items-center">
        <Link path="Gaming/0. Workshop.md" icon="gamepad-2">
          Playing
        </Link>
        <GameStudioModal />
      </header>
      <Scroller className="h-30" wrapperClassName="gap-2">
        {games.map((game) => (
          <GameItem key={game.$path} game={game} />
        ))}
      </Scroller>
    </Card>
  )
}
