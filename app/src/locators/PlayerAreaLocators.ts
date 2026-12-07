import { getSheetMusicLine } from '@gamepark/paneveggio/material/Action'
import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { DropAreaDescription, HandLocator, ItemContext, ListLocator, Locator, MaterialContext, PileLocator } from '@gamepark/react-game'
import { isMoveItemType, Location, MaterialItem, MaterialMove } from '@gamepark/rules-api'
import { getSelected } from '../material/selection'
import {
  apprenticesMaxGap,
  apprenticesY,
  boardWidth,
  cardHeight,
  cardPitch,
  cardRadius,
  cardWidth,
  contactStep,
  contactsY,
  contactX,
  handMaxAngle,
  handRadius,
  handY,
  leftColumnX,
  masterBoardCenter,
  masterHeight,
  musiciansMaxGap,
  musiciansY,
  partnersX,
  playerBoardItem,
  reserveY,
  rowX,
  turnDiscardMaxGap
} from './TableLayout'
import { cardHoverTransform } from './CardHover'

type Context = MaterialContext<PlayerColor, MaterialType, LocationType>
type ItemCtx = ItemContext<PlayerColor, MaterialType, LocationType>
type Loc = Location<PlayerColor, LocationType>

/** The owner of the cards sees their faces. */
const isOwner = (location: Loc, context: Context) => location.player === context.player

/**
 * Where a card dropped in a row or a column goes: the size of a card, not the whole board (the default for what is placed
 * on a board), as the hand lies on the board.
 */
const cardDropArea = () => new DropAreaDescription<PlayerColor, MaterialType, LocationType>({ width: cardWidth, height: cardHeight, borderRadius: cardRadius })

/** A list of cards next to the board: a card is dropped where it will lie, after the last one. */
class CardListLocator extends ListLocator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.PlayerBoard
  getParentItem = playerBoard
  locationDescription = cardDropArea()

  getLocationCoordinates(location: Loc, context: Context, index = this.getLocationIndex(location, context) ?? this.countListItems(location, context)) {
    return super.getLocationCoordinates(location, context, index)
  }

  getHoverTransform(item: MaterialItem<PlayerColor, LocationType>, context: ItemCtx) {
    return cardHoverTransform(item, context)
  }
}

/** The static board item of the player who owns the location. */
export const playerBoard = (location: Loc, context: Context): MaterialItem<PlayerColor, LocationType> => playerBoardItem(context.rules, location.player!)

// ------------------------------------------------------------------ around the board (cm from the centre of the board)

export class FirstPlayerLocator extends Locator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.PlayerBoard
  getParentItem = playerBoard
  coordinates = { x: leftColumnX, y: contactsY }

  getHoverTransform(item: MaterialItem<PlayerColor, LocationType>, context: ItemCtx) {
    return cardHoverTransform(item, context)
  }
}

/** The 4 piles of Contacts. Their owner sees them in steps (the banner of each card under the top one), the others a pile. */
/**
 * A pile of Contacts, where a discard is spread or a card of the hand swapped: dropped there, or put there with a click
 * once selected (a click on the top card of the pile does the same, see CharacterCardDescription).
 */
class ContactPileDescription extends DropAreaDescription<PlayerColor, MaterialType, LocationType> {
  width = cardWidth
  height = cardHeight
  borderRadius = cardRadius

  canShortClick(move: MaterialMove, location: Location<PlayerColor, LocationType>, context: Context) {
    if (!this.isMoveToLocation(move, location, context) || !isMoveItemType(MaterialType.CharacterCard)(move)) return false
    const selected = getSelected(context.rules, MaterialType.CharacterCard).getIndexes()
    return !selected.length || selected.includes(move.itemIndex)
  }
}

export class ContactsLocator extends Locator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.PlayerBoard
  getParentItem = playerBoard
  locationDescription = new ContactPileDescription()

  getCoordinates(location: Loc) {
    return { x: contactX(location.id), y: contactsY }
  }

  /**
   * The cards of a pile move up when a card is put on it, and down when its top card is taken: with the size of the pile
   * as a dependency, the framework moves them during the animation of that card, not once it is over.
   */
  getPositionDependencies(location: Loc, context: Context) {
    return context.rules.material(MaterialType.CharacterCard).location(LocationType.Contacts).player(location.player).locationId(location.id).length
  }

  getItemCoordinates(item: MaterialItem<PlayerColor, LocationType>, context: ItemCtx) {
    const { x = 0, y = 0 } = this.getCoordinates(item.location)
    const depth = item.location.x ?? 0
    const step = isOwner(item.location, context) ? contactStep : 0.05
    return { x, y: y - depth * step, z: (10 - depth) * 0.05 }
  }

  getHoverTransform(item: MaterialItem<PlayerColor, LocationType>, context: ItemCtx) {
    return cardHoverTransform(item, context)
  }
}

export class TurnDiscardLocator extends CardListLocator {
  coordinates = { x: leftColumnX, y: musiciansY }
  gap = { y: 1.5 }
  maxGap = { y: turnDiscardMaxGap }
}

/** Beyond 5 musicians they overlap, each one over the next: their violins are on their right edge. */
export class PartnerMusiciansLocator extends CardListLocator {
  coordinates = { x: partnersX, y: musiciansY, z: 1 }
  gap = { x: cardPitch, z: -0.05 }
  maxGap = { x: musiciansMaxGap }
}

export class PartnerApprenticesLocator extends CardListLocator {
  coordinates = { x: partnersX, y: apprenticesY }
  gap = { x: cardPitch }
  maxGap = { x: apprenticesMaxGap }
}

/**
 * Solo: the line of Contacts of Stradivarius, above his board, from left to right, within the width of the board
 * [S14]. A card of the hand of the player can be dropped on any of its cards to swap them (DrawRule).
 */
export class StradivariusContactsLocator extends ListLocator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.PlayerBoard
  getParentItem = playerBoard
  coordinates = { x: rowX, y: contactsY }
  gap = { x: cardPitch }
  maxGap = { x: boardWidth - cardWidth }

  getHoverTransform(item: MaterialItem<PlayerColor, LocationType>, context: ItemCtx) {
    return cardHoverTransform(item, context)
  }
}

/** Solo: the activity track of the board of Stradivarius, its 4 circles (% of the board, measured on the image). */
const activityX = [24.8, 37.3, 50, 62.8]

export class ActivityTrackLocator extends Locator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.PlayerBoard
  getParentItem = playerBoard

  getPositionOnParent(location: Loc) {
    return { x: activityX[((location.x as number) ?? 1) - 1], y: 15.3 }
  }
}

/** The hand of the player displayed, fanned out over the printed help of the board: face down for the others. */
export class PlayerHandLocator extends HandLocator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.PlayerBoard
  getParentItem = playerBoard
  coordinates = { x: 0, y: handY, z: 1 }
  radius = handRadius
  maxAngle = handMaxAngle
  locationDescription = new DropAreaDescription<PlayerColor, MaterialType, LocationType>({ width: boardWidth, height: cardHeight, borderRadius: cardRadius })

  getHoverTransform(item: MaterialItem<PlayerColor, LocationType>, context: ItemCtx) {
    const hover = cardHoverTransform(item, context)
    return hover.length ? [`rotateZ(${-this.getItemRotateZ(item, context)}${this.rotationUnit})`, ...hover] : hover
  }
}

/** Draft: the packet to choose from, in a row where the Contacts will be (they are laid out after the draft). */
export class DraftPacketLocator extends ListLocator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.PlayerBoard
  getParentItem = playerBoard
  coordinates = { x: rowX, y: contactsY }

  getGap(location: Loc, context: Context) {
    return isOwner(location, context) ? { x: cardPitch * 0.75 } : { x: 0.05, y: -0.05 }
  }
}

/**
 * Setup "Players choose": the starting cards left to choose, in a row on the Master Luthier board; a chosen one next to
 * the board of its player, where the discard of the turn will be.
 */
export class StartingCardsLocator extends ListLocator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.PlayerBoard
  gap = { x: cardPitch }

  getParentItem(location: Loc, context: Context) {
    return location.player === undefined ? undefined : playerBoard(location, context)
  }

  getCoordinates(location: Loc) {
    if (location.player !== undefined) return { x: leftColumnX, y: musiciansY }
    return { x: masterBoardCenter.x - 2 * cardPitch, y: masterBoardCenter.y - masterHeight / 2 + 4.5 }
  }
}

/** The tokens given back by another player, waiting to become ducats or studies (D2): under the frame of the resources. */
export class ReturnedTokensLocator extends PileLocator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.PlayerBoard
  getParentItem = playerBoard
  positionOnParent = { x: 45, y: 67 }
  radius = { x: 2, y: 0.3 }
}

/**
 * The tokens not used yet, on the left of the hand: the Violin tokens above, the Lutherie tokens under them, each in a
 * tidy pile with the number left written on its top token (Ludo, 23/11/2026; see reserveNumber in Material).
 */
export class ReserveLocator extends PileLocator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.PlayerBoard
  getParentItem = playerBoard
  coordinates = { x: leftColumnX, y: reserveY }
  radius = 0.15
  /** Not turned: the number written on the top token stays straight. */
  maxAngle = 0

  getPileId(item: MaterialItem<PlayerColor, LocationType>, context: ItemCtx) {
    return `${super.getPileId(item, context)}-${context.type}`
  }

  getItemCoordinates(item: MaterialItem<PlayerColor, LocationType>, context: ItemCtx) {
    const { x = 0, y = 0, z = 0 } = super.getItemCoordinates(item, context)
    return { x, y: y + (context.type === MaterialType.ViolinToken ? -1 : 1) * reserveGap, z }
  }
}

/** Half the distance between the pile of Violin tokens and the pile of Lutherie tokens of the reserve, close together (Ludo, 23/11/2026). */
const reserveGap = 1.1

// ------------------------------------------------------------------ on the board (% of the board, measured on BGA)

/** The 7 beats (x) and the 5 action lines of the sheet music: the notes go on the intersections. */
export class SheetMusicLocator extends Locator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.PlayerBoard
  getParentItem = playerBoard

  getPositionOnParent(location: Loc) {
    return { x: 35.9 + (location.x ?? 0) * 6.9, y: 14.8 + getSheetMusicLine(location.id) * 7.76 }
  }
}

/** Ducats and Studies areas, in the frame under the sheet music. */
/**
 * The ducats or the studies of each player: a tidy pile, its number written on the top token (Ludo, 20/11/2026:
 * spreading the tokens tells nothing, a counter does; see LutherieTokenDescription).
 */
class BoardAreaLocator extends PileLocator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.PlayerBoard
  getParentItem = playerBoard
  radius = 0.15
  /** Not turned: the number written on the top token stays straight. */
  maxAngle = 0
}

export const ducatsLocator = new BoardAreaLocator({ positionOnParent: { x: 17.8, y: 59.7 } })
export const studiesLocator = new BoardAreaLocator({ positionOnParent: { x: 72.5, y: 59.7 } })

/** The wood stock: one pile per wood, from the left of its frame. */
export class WoodStockLocator extends ListLocator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.PlayerBoard
  getParentItem = playerBoard
  positionOnParent = { x: 35, y: 59.7 }
  gap = { x: 1.5 }
}

/** Heritage: a cut-out under each mark 4, 3, 2, 1, on the right edge of the board. */
const heritageY: Record<number, number> = { 4: 21.5, 3: 34.6, 2: 48.0, 1: 61.1 }

/**
 * A cut-out of the Heritage, where a violin can be dropped to valorize it (Ludo, 23/11/2026: a violin could not be
 * valorized, the Heritage had no drop area). The cut-outs are 2.7 cm apart.
 */
class HeritageDescription extends DropAreaDescription<PlayerColor, MaterialType, LocationType> {
  width = 2.4
  height = 2.4
  borderRadius = 0.4
}

export class HeritageLocator extends PileLocator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.PlayerBoard
  getParentItem = playerBoard
  radius = { x: 0.7, y: 0.1 }
  locationDescription = new HeritageDescription()

  getPositionOnParent(location: Loc) {
    return { x: 88.4, y: heritageY[location.id] }
  }
}
