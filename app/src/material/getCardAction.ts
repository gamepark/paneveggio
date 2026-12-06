import { CustomMoveType } from '@gamepark/paneveggio/material/CustomMoveType'
import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { isCustomMoveType, isMoveItemType, MaterialMove } from '@gamepark/rules-api'

type Move = MaterialMove<PlayerColor, MaterialType, LocationType>

/** What the move does with the card, as written on its button. */
export const getCardAction = (move: Move, card: number, from: LocationType): string | undefined => {
  if (isMoveItemType(MaterialType.CharacterCard)(move) && move.itemIndex === card) {
    switch (move.location.type) {
      case LocationType.TurnDiscard:
        return 'discard'
      case LocationType.PartnerMusicians:
      case LocationType.PartnerApprentices:
        return 'place'
      case LocationType.PlayerHand:
        if (from === LocationType.PartnerMusicians || from === LocationType.PartnerApprentices) return 'take-back'
        return from === LocationType.Deck ? 'draw' : 'take'
    }
  }
  if (isCustomMoveType(CustomMoveType.ChooseCard)(move) && move.data === card) return 'activate'
  return undefined
}
