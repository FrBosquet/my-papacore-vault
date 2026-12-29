export const GAMES_FOLDER = 'Gaming/Games'

export type GameState = 'backlog' | 'bought' | 'playing' | 'finished'

/** Same rules as the State formula of the bases in `Gaming/`. */
export const getGameState = ({
  bought,
  start,
  end,
}: {
  bought?: unknown
  start?: unknown
  end?: unknown
}): GameState => {
  if (end) return 'finished'
  if (start) return 'playing'
  return bought ? 'bought' : 'backlog'
}

/** Reads a number from a form field. Empty or invalid fields give undefined. */
export const parseOptionalNumber = (value: unknown): number | undefined => {
  const text = String(value ?? '')
    .trim()
    .replace(',', '.')
  if (!text) return undefined

  const number = Number(text)
  return Number.isFinite(number) ? number : undefined
}
