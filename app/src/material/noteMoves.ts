import { BEATS, SheetMusic } from '@gamepark/paneveggio/logic/SheetMusic'
import { CustomMoveType, NoteMove, NoteMoveType } from '@gamepark/paneveggio/material/CustomMoveType'
import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { isCustomMoveType, Location, MaterialMove, MaterialRules } from '@gamepark/rules-api'

type Rules = MaterialRules<PlayerColor, MaterialType, LocationType>

/**
 * Where the notes of a player go with a move of one note (up, down, swap with the next one), not with a shift of the
 * whole sheet music: a note can be dragged there (review of Romain, 11/12/2026).
 */
export const getNoteDestinations = (rules: Rules, move: MaterialMove, player: PlayerColor): { note: number; location: Location<PlayerColor, LocationType> }[] => {
  if (!isCustomMoveType<CustomMoveType, NoteMove>(CustomMoveType.MoveNote)(move)) return []
  const noteMove = move.data
  if (!noteMove) return []
  const type = noteMove.type
  if (type !== NoteMoveType.Up && type !== NoteMoveType.Down && type !== NoteMoveType.Swap) return []
  if (rules.game.rule?.player !== player) return []
  const sheetMusic = new SheetMusic(rules, player)
  // While a swap is animated, one note has moved and not the other yet: a beat has no note.
  if (new Set(sheetMusic.notes.getItems().map((note) => note.location.x)).size !== BEATS) return []
  return sheetMusic.apply(noteMove).map(([note, id, x]) => ({ note, location: { type: LocationType.SheetMusic, player, id, x } }))
}

/** Where a note goes with a move of one note, if it moves. */
export const getNoteDestination = (rules: Rules, move: MaterialMove, note: number): Location<PlayerColor, LocationType> | undefined => {
  const { location } = rules.material(MaterialType.NoteToken).getItem(note)
  if (location.type !== LocationType.SheetMusic) return undefined
  return getNoteDestinations(rules, move, location.player!).find((destination) => destination.note === note)?.location
}
