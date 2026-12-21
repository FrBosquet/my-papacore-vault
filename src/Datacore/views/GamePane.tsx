import { GameToolbar } from '../components/games/game-toolbar'

export const GamePane = () => {
  const thisGame = dc.useCurrentFile()

  return <GameToolbar game={thisGame} />
}
