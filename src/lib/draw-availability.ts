import { isGameClosed } from '@/lib/game-time'
import type { Game } from '@/types/game'

export const isDrawAvailable = (game: Pick<Game, 'isActive' | 'endDateTime'>) =>
  game.isActive === true && !isGameClosed(game.endDateTime)

// Keep a saved slip on its original draw, but never trust its persisted status.
export const resolveSelectedDraw = (selected: Game | null, games: Game[] | undefined): Game | null =>
  selected ? games?.find((game) => game.gameID === selected.gameID) ?? { ...selected, isActive: false } : null
