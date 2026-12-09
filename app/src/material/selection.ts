import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { isMoveItemType, MaterialItem, MaterialMove, MaterialRules, MoveItem } from '@gamepark/rules-api'

type Rules = MaterialRules<PlayerColor, MaterialType, LocationType>
type Move = MaterialMove
type CardMove = MoveItem

/**
 * A card selected with its button, to choose then where it goes. It keeps its selection once moved another way (dragged):
 * it does not count out of the hand or the discard.
 */
const selectable = [LocationType.PlayerHand, LocationType.TurnDiscard]

export const isSelected = (item: MaterialItem<PlayerColor, LocationType>) => !!item.selected && selectable.includes(item.location.type)

/**
 * The moves of a card to a place chosen among several: a pile of Contacts (a discard to spread, a card of the hand to swap
 * with a Contact of an opponent), or in solo a card of the line of Stradivarius whose place it takes.
 */
export const getPlacements = (moves: Move[]): CardMove[] =>
  moves
    .filter(isMoveItemType(MaterialType.CharacterCard))
    .filter((move) => move.location.type === LocationType.Contacts || move.location.type === LocationType.StradivariusContacts)

/** With several cards to place, the player selects one first. */
export const needsSelection = (placements: CardMove[]) => new Set(placements.map((move) => move.itemIndex)).size > 1

/** The moves of the card to place now: the only one that can be placed, or the one selected. */
export const getCurrentPlacements = (rules: Rules, moves: Move[]): CardMove[] => {
  const placements = getPlacements(moves)
  if (!needsSelection(placements)) return placements
  const selected = rules.material(MaterialType.CharacterCard).filter(isSelected).getIndexes()
  return placements.filter((move) => selected.includes(move.itemIndex))
}
