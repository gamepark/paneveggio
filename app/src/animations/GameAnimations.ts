import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { RuleId } from '@gamepark/paneveggio/rules/RuleId'
import { ItemContext, Locator, MaterialContext, MaterialGameAnimations, Trajectory } from '@gamepark/react-game'
import { isCreateItem, isDeleteItem, isDeleteItemsAtOnce, isMoveItem, isMoveItemsAtOnce, Location, MaterialItem, MaterialMove } from '@gamepark/rules-api'
import { areaOwner } from '../locators/AreaOwner'
import { getDisplayedPlayer, panelSpot } from '../locators/TableLayout'

type Context = MaterialContext<PlayerColor, MaterialType, LocationType>
type Loc = Partial<Location<PlayerColor, LocationType>>
type Move = MaterialMove<PlayerColor, MaterialType, LocationType>

export const gameAnimations = new MaterialGameAnimations<PlayerColor, MaterialType, LocationType>()

/** The player whose area, not displayed, holds this place; undefined when the place can be seen. */
const hiddenOwner = (location: Loc | undefined, context: Context): PlayerColor | undefined => {
  const owner = areaOwner(location, context)
  return owner === getDisplayedPlayer(context.rules, context.player) ? undefined : owner
}

const origins = (move: Move, context: Context): Loc[] => {
  const locationOf = (type: MaterialType, index: number) => context.rules.game.items[type]?.[index]?.location
  if (isMoveItem(move) || isDeleteItem(move)) return [locationOf(move.itemType, move.itemIndex)].filter((location) => location !== undefined)
  if (isMoveItemsAtOnce(move) || isDeleteItemsAtOnce(move)) {
    return move.indexes.map((index) => locationOf(move.itemType, index)).filter((location) => location !== undefined)
  }
  return []
}

const destination = (move: Move): Loc | undefined =>
  isMoveItem(move) || isMoveItemsAtOnce(move) ? (move.location as Loc) : isCreateItem(move) ? move.item.location : undefined

/** Behind the panel of a player: all that the table shows of a player who is not displayed. */
class BehindPanelLocator extends Locator<PlayerColor, MaterialType, LocationType> {
  placeItem(item: MaterialItem<PlayerColor, LocationType>, context: ItemContext<PlayerColor, MaterialType, LocationType>) {
    const { x, y } = panelSpot(context.rules, item.location.player!, context.player)
    return [`translate3d(${x}em, ${y}em, 0em)`, 'scale(0.3)']
  }
}

const behindPanelLocator = new BehindPanelLocator()

const behindPanel = (player: PlayerColor, at: 0 | 1) => ({ at, locator: behindPanelLocator, location: { player } })

/** What happens entirely inside areas that are not displayed is not shown. */
gameAnimations
  .configure((move, context) => {
    const places = [...origins(move, context), destination(move)].filter((location) => location !== undefined)
    return places.length > 0 && places.every((location) => hiddenOwner(location, context) !== undefined)
  })
  .skip()

/** An item that goes to an area that is not displayed, or comes from one, goes behind the panel of its player, or comes out from there. */
const behindPanelTrajectory = (
  context: ItemContext<PlayerColor, MaterialType, LocationType>,
  move: Move
): Trajectory<PlayerColor, MaterialType, LocationType> => {
  const from = hiddenOwner(context.rules.game.items[context.type]?.[context.index]?.location, context)
  const to = hiddenOwner(destination(move), context)
  return {
    waypoints: [...(from !== undefined ? [behindPanel(from, 0)] : []), ...(to !== undefined ? [behindPanel(to, 1)] : [])],
    // Hidden at both ends (one of several items moved at once): it stays behind the panel
    ...(from !== undefined && to !== undefined && { elevation: false })
  }
}

/**
 * Setup "Players choose": the 8 cards of the deck chosen and the 7 notes of its sheet music reach the player 3 times
 * faster, there are many of them.
 */
gameAnimations
  .configure((move, context) => {
    if (context.rules.game.rule?.id !== RuleId.ChooseStartingDeck) return false
    if (isCreateItem(move)) return move.itemType === MaterialType.NoteToken
    return isMoveItem(move) && move.itemType === MaterialType.CharacterCard && origins(move, context)[0]?.type === LocationType.StartingCards
  })
  .duration(333)
  .trajectory(behindPanelTrajectory)

gameAnimations
  .configure((move, context) => [...origins(move, context), destination(move)].some((location) => hiddenOwner(location, context) !== undefined))
  .trajectory(behindPanelTrajectory)

/**
 * Tutorial: the Lutherie tokens that leave a violin or a wood, or go onto one, move slowly. At the end of the Workshop the
 * same token leaves the worn violin and goes onto the wood that ages: too fast, the player could not tell which came first
 * (Ludo, 11/12/2026: "le violon en stock gagne en qualité avant l'usure… c'est trop rapide").
 */
gameAnimations
  .configure((move, context) => {
    if (!context.rules.game.tutorial || !isMoveItem(move) || move.itemType !== MaterialType.LutherieToken) return false
    return move.location.type === LocationType.OnViolin || origins(move, context)[0]?.type === LocationType.OnViolin
  })
  .duration(1500)
