import { BEATS, SheetMusic } from '@gamepark/paneveggio/logic/SheetMusic'
import { CustomMoveType, NoteMove, NoteMoveType } from '@gamepark/paneveggio/material/CustomMoveType'
import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { isCreateItemType, isCustomMoveType, isMoveItemType, Location, MaterialMove, MaterialRules } from '@gamepark/rules-api'
import { isEqual, uniqWith } from 'es-toolkit'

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

/**
 * Setup (ArrangeStart): where a note goes on the sheet music, when the move places one. A note waiting in the turn discard
 * moves there; in a game started before v1.0.1, the note is created there.
 */
export const getNotePlacement = (move: MaterialMove): Location<PlayerColor, LocationType> | undefined => {
  if (isMoveItemType<PlayerColor, MaterialType, LocationType>(MaterialType.NoteToken)(move) && move.location.type === LocationType.SheetMusic) {
    return move.location as Location<PlayerColor, LocationType>
  }
  if (isCreateItemType<PlayerColor, MaterialType, LocationType>(MaterialType.NoteToken)(move) && move.item.location.type === LocationType.SheetMusic) {
    return move.item.location
  }
  return undefined
}

/** Setup: the places of the sheet music where the player can put a note. */
export const getNotePlacements = (rules: Rules, player?: PlayerColor): Location<PlayerColor, LocationType>[] => {
  if (player === undefined || !rules.isTurnToPlay(player)) return []
  const locations = rules.getLegalMoves(player).flatMap((move) => getNotePlacement(move) ?? [])
  return uniqWith(locations, isEqual)
}

/**
 * Setup: the move a click on a place of the sheet music plays: the first note waiting in the turn discard goes there (all
 * of them can go, the click needs one move), or the note is created there.
 */
export const isNotePlacementClick = (rules: Rules, move: MaterialMove, location: Location<PlayerColor, LocationType>): boolean => {
  if (!isEqual(getNotePlacement(move), location)) return false
  if (!isMoveItemType(MaterialType.NoteToken)(move)) return true
  const first = rules.material(MaterialType.NoteToken).location(LocationType.TurnDiscard).player(location.player).minBy((item) => item.location.x!)
  return move.itemIndex === first.getIndex()
}
