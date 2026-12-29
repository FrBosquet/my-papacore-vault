import { GameToolbar } from '../components/games/game-toolbar'
import { LIVE_QUERY_SETTINGS } from '../utils/pending'

export const GamePane = () => {
  const thisGame = dc.useCurrentFile(LIVE_QUERY_SETTINGS)

  return <GameToolbar game={thisGame} />
}
