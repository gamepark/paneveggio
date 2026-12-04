import { CustomMoveType } from '@gamepark/paneveggio/material/CustomMoveType'
import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { MaterialContext } from '@gamepark/react-game'
import { isCustomMoveType, isMoveItem, Location, MaterialMove } from '@gamepark/rules-api'

type Context = MaterialContext<PlayerColor, MaterialType, LocationType>

/** The player in whose area a place lies: the one it names, or the one of the item it is on (a violin on a musician…). */
export const areaOwner = (location: Partial<Location<PlayerColor, LocationType>> | undefined, context: Context): PlayerColor | undefined => {
  if (location?.type === undefined) return undefined
  const parentType = context.locators[location.type]?.parentItemType
  if (location.parent !== undefined && parentType !== undefined) {
    return areaOwner(context.rules.game.items[parentType]?.[location.parent]?.location, context)
  }
  return parentType === MaterialType.PlayerBoard ? location.player : undefined
}

/**
 * The player in whose area a move is played: where a wood, a token or a card goes, or the area of the musician chosen for an
 * effect.
 */
export const targetArea = (move: MaterialMove<PlayerColor, MaterialType, LocationType>, context: Context): PlayerColor | undefined => {
  if (isMoveItem(move)) return areaOwner(move.location, context)
  if (isCustomMoveType(CustomMoveType.ChooseCard)(move)) return areaOwner(context.rules.game.items[MaterialType.CharacterCard]?.[move.data]?.location, context)
  return undefined
}
