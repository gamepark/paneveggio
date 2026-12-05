import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { ItemContext } from '@gamepark/react-game'
import { isMoveItemType, MaterialItem } from '@gamepark/rules-api'
import { boardHeight, boardWidth, cardHeight, cardWidth, masterBoardCenter, masterHeight, masterWidth, tableBoundaries } from './TableLayout'

type Item = MaterialItem<PlayerColor, LocationType>
type ItemCtx = ItemContext<PlayerColor, MaterialType, LocationType>

/**
 * A card under the pointer is seen up close, so that its texts can be read when the whole table is shown (Ludo,
 * 19/11/2026). 3 times its size: as large on the screen as the 4 times of the former, wider table.
 */
const hoverScale = 3

/** Where the card is on the table. */
const cardOnTable = (item: Item, context: ItemCtx) => {
  const locator = context.locators[item.location.type]!
  const { x = 0, y = 0 } = locator.getItemCoordinates(item, context)
  const onParent = locator.getPositionOnParent(item.location, context)
  if (locator.parentItemType === MaterialType.PlayerBoard) {
    return { x: ((onParent.x - 50) / 100) * boardWidth + x, y: ((onParent.y - 50) / 100) * boardHeight + y }
  }
  if (locator.parentItemType === MaterialType.MasterBoard) {
    return {
      x: masterBoardCenter.x + ((onParent.x - 50) / 100) * masterWidth + x,
      y: masterBoardCenter.y + ((onParent.y - 50) / 100) * masterHeight + y
    }
  }
  return { x, y }
}

/**
 * A musician where the player can put a wood now (Crafting), or one of whose violins the player can restore now
 * (Restoration), does not grow under the pointer: its free slots and its violins would be hidden under the enlarged card,
 * which only shows drawings of them, and the click or the drop would land on the card (its help) instead (Ludo,
 * 22/11/2026: "je ne peux toujours pas cliquer sur les violons de mon adversaire").
 */
export const isMusicianTarget = (context: ItemCtx) => {
  if (context.player === undefined || !context.rules.isTurnToPlay(context.player)) return false
  const violins = context.rules.material(MaterialType.ViolinToken)
  return context.rules
    .getLegalMoves(context.player)
    .some(
      (move) =>
        (isMoveItemType(MaterialType.ViolinToken)(move) && move.location.type === LocationType.MusicianSlot && move.location.parent === context.index) ||
        (isMoveItemType(MaterialType.LutherieToken)(move) &&
          move.location.type === LocationType.OnViolin &&
          violins.getItem(move.location.parent!)?.location.type === LocationType.MusicianSlot &&
          violins.getItem(move.location.parent!)?.location.parent === context.index)
    )
}

/** The card is in the right half of the table. */
export const isOnRightOfTable = (item: Item, context: ItemCtx) => {
  const table = tableBoundaries(context.rules, context.player)
  return cardOnTable(item, context).x > (table.xMin + table.xMax) / 2
}

/** How far a span has to move along one axis to lie between `min` and `max`: nothing when it already does. */
const pushInside = (center: number, half: number, min: number, max: number): number => Math.min(Math.max(center, min + half), max - half) - center

/**
 * The transform of a hovered card. A card near the edge of the table is pushed back inside it. A face-down card is not
 * enlarged: it would only show a bigger back.
 */
export const cardHoverTransform = (item: Item, context: ItemCtx): string[] => {
  if (context.type === MaterialType.CharacterCard && item.id === undefined) return []
  if (isMusicianTarget(context)) return []
  const { x, y } = cardOnTable(item, context)
  const table = tableBoundaries(context.rules, context.player)
  const dx = pushInside(x, (cardWidth * hoverScale) / 2, table.xMin, table.xMax)
  const dy = pushInside(y, (cardHeight * hoverScale) / 2, table.yMin, table.yMax)
  return [`translate3d(${dx}em, ${dy}em, ${hoverHeight}em)`, `scale(${hoverScale})`]
}

/**
 * How high a hovered card rises above the table: above the item menus too (the help buttons of the Master Luthier, the
 * shifts of the sheet music…), that the framework raises about 15 cm.
 */
const hoverHeight = 20
