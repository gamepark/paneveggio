import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { MaterialItem, MaterialRules } from '@gamepark/rules-api'

type Rules = MaterialRules<PlayerColor, MaterialType, LocationType>

/**
 * A card or a wood selected, to choose then where it goes. It keeps its selection once moved from another area than the one
 * displayed (the framework only unselects the items on screen): it does not count there, or it would block the next clicks.
 */
const selectable = [LocationType.PlayerHand, LocationType.TurnDiscard, LocationType.WoodStock]

export const isSelected = (item: MaterialItem<PlayerColor, LocationType>) => !!item.selected && selectable.includes(item.location.type)

export const getSelected = (rules: Rules, type: MaterialType.CharacterCard | MaterialType.ViolinToken) => rules.material(type).filter(isSelected)
