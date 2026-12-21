import { css } from '@emotion/react'
import { Action, getSheetMusicLine } from '@gamepark/paneveggio/material/Action'
import { startingDeckCards, startingDecks } from '@gamepark/paneveggio/material/StartingDeck'
import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { DeckLocator, DropAreaDescription, HandLocator, ItemContext, ListLocator, Locator, MaterialContext, PileLocator } from '@gamepark/react-game'
import { isMoveItemType, Location, MaterialItem, MaterialMove } from '@gamepark/rules-api'
import { isEqual } from 'es-toolkit'
import { getNoteDestination, getNoteDestinations, getNotePlacement, getNotePlacements, isNotePlacementClick } from '../material/noteMoves'
import {
  apprenticesY,
  boardWidth,
  cardHeight,
  cardPitch,
  cardRadius,
  cardWidth,
  contactsMaxGap,
  contactStep,
  contactsY,
  contactX,
  handGapMaxAngle,
  handMaxAngle,
  handWidth,
  handX,
  handRadius,
  handY,
  isSpreadingDiscards,
  firstPlayerX,
  firstPlayerY,
  leftColumnX,
  masterBoardCenter,
  masterHeight,
  partnersMaxGap,
  musiciansY,
  partnersX,
  playerBoardItem,
  reserveY,
  rowX,
  spreadDiscardsMaxGap,
  studiesPosition,
  turnDiscardX
} from './TableLayout'
import { cardHoverTransform } from './CardHover'
import { gold, goldLight, woodDark } from '../theme'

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
  coordinates = { x: firstPlayerX, y: firstPlayerY }

  getHoverTransform(item: MaterialItem<PlayerColor, LocationType>, context: ItemCtx) {
    return cardHoverTransform(item, context, { width: cardHeight, height: cardWidth })
  }
}

/**
 * The 4 piles of Contacts. Their owner sees them in steps (the banner of each card under the top one), the others a pile.
 * A discard is spread there or a card of the hand swapped: dropped, or put with the button of the pile (PlayerBoardDescription).
 */
export class ContactsLocator extends ListLocator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.PlayerBoard
  getParentItem = playerBoard
  locationDescription = cardDropArea()
  /** A deep pile is squeezed: its steps never go out of the table. */
  maxGap = { y: -contactsMaxGap }

  getCoordinates(location: Loc) {
    return { x: contactX(location.id), y: contactsY, z: 0.6 }
  }

  /** The top card (x = 0) is the lowest and the highest one: each card under it is a step up. */
  getGap(location: Loc, context: Context) {
    return { y: isOwner(location, context) ? -contactStep : -0.05, z: -0.05 }
  }

  /** A card is dropped on the pile, not in the middle of its steps. */
  getLocationCoordinates(location: Loc, context: Context, index = this.getLocationIndex(location, context)) {
    return index === undefined ? this.getCoordinates(location) : super.getLocationCoordinates(location, context, index)
  }

  /**
   * The cards of a pile move up when a card is put on it, and down when its top card is taken: with the size of the pile
   * as a dependency, the framework moves them during the animation of that card, not once it is over.
   */
  getPositionDependencies(location: Loc, context: Context) {
    return context.rules.material(MaterialType.CharacterCard).location(LocationType.Contacts).player(location.player).locationId(location.id).length
  }

  getHoverTransform(item: MaterialItem<PlayerColor, LocationType>, context: ItemCtx) {
    return cardHoverTransform(item, context)
  }
}

/**
 * The cards discarded during the turn: a tidy pile over its notch of the board, above it (review of Romain, 10/12/2026).
 * While its owner spreads them on their Contacts, they are laid out in a row over the sheet music, each one within reach:
 * the cards go on the piles in any order (RULES p. 14: "à votre convenance"), not only the top one of the pile.
 */
export class TurnDiscardLocator extends ListLocator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.PlayerBoard
  getParentItem = playerBoard
  locationDescription = cardDropArea()

  getCoordinates(location: Loc, context: Context) {
    return { x: turnDiscardX, y: musiciansY, z: isSpreadingDiscards(context.rules, location.player) ? 2 : 0.1 }
  }

  getGap(location: Loc, context: Context) {
    return isSpreadingDiscards(context.rules, location.player) ? { x: cardPitch } : { x: -0.05, y: -0.05 }
  }

  getMaxGap(location: Loc, context: Context) {
    return isSpreadingDiscards(context.rules, location.player) ? { x: spreadDiscardsMaxGap } : {}
  }

  getPositionDependencies(location: Loc, context: Context) {
    return [super.getPositionDependencies(location, context), isSpreadingDiscards(context.rules, location.player)]
  }

  getHoverTransform(item: MaterialItem<PlayerColor, LocationType>, context: ItemCtx) {
    return context.type === MaterialType.NoteToken ? [] : cardHoverTransform(item, context)
  }

  /** Setup: the 7 notes waiting to go onto the sheet music, in 2 columns over the place of a card. */
  getItemCoordinates(item: MaterialItem<PlayerColor, LocationType>, context: ItemCtx) {
    if (context.type !== MaterialType.NoteToken) return super.getItemCoordinates(item, context)
    const index = item.location.x ?? 0
    return { x: turnDiscardX + ((index % 2) - 0.5) * waitingNoteGap.x, y: musiciansY + (Math.floor(index / 2) - 1.5) * waitingNoteGap.y, z: 0.1 }
  }
}

const waitingNoteGap = { x: 2.4, y: 1.9 }

/** Beyond 5 musicians they overlap, each one over the next: their violins are on their right edge. */
export class PartnerMusiciansLocator extends CardListLocator {
  coordinates = { x: partnersX, y: musiciansY, z: 1 }
  gap = { x: cardPitch, z: -0.05 }
  maxGap = { x: partnersMaxGap }
}

export class PartnerApprenticesLocator extends CardListLocator {
  coordinates = { x: partnersX, y: apprenticesY, z: 0.1 }
  gap = { x: cardPitch }
  maxGap = { x: partnersMaxGap }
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

/** The hand of the player displayed, fanned out over the printed help of the board and the room on its left: face down for the others. */
export class PlayerHandLocator extends HandLocator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.PlayerBoard
  getParentItem = playerBoard
  coordinates = { x: handX, y: handY, z: 1 }
  radius = handRadius
  maxAngle = handMaxAngle
  gapMaxAngle = handGapMaxAngle
  locationDescription = new DropAreaDescription<PlayerColor, MaterialType, LocationType>({ width: handWidth, height: cardHeight, borderRadius: cardRadius })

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
 * Setup "Players choose": the 5 starting decks under the Master Luthier board, centred on it, a row of 3 and a row of 2
 * under it. Each deck is a pile at the place of its action (the id of the location), its starting card on top.
 * A pile goes up and left by the gap of the deck for each card: the room between two piles counts it in.
 */
export class StartingCardsLocator extends DeckLocator<PlayerColor, MaterialType, LocationType> {
  getCoordinates(location: Loc) {
    const index = (location.id as Action) - 1
    const row = index < 3 ? 0 : 1
    const column = row === 0 ? index - 1 : index - 3.5
    // The centre of the pile, then its bottom card, half the spread of the pile lower and further right
    const x = masterBoardCenter.x + column * (cardWidth + startingPileSpread + startingPilesGap)
    const y = masterBoardCenter.y + masterHeight / 2 + startingPilesGap + (cardHeight + startingPileSpread) / 2 + row * (cardHeight + startingPileSpread + startingPilesGap)
    return { x: x + startingPileSpread / 2, y: y + startingPileSpread / 2 }
  }

  /** The cards of the deck in their order (musician, Contacts, hand), the starting card on top of them. */
  getItemIndex(item: MaterialItem<PlayerColor, LocationType>, context: ItemCtx) {
    const deck = startingDeckCards(startingDecks[item.location.id as Action])
    return context.type === MaterialType.StartingCard ? deck.length : deck.indexOf(item.id as number)
  }
}

/** The 8 cards of a deck and its starting card: 8 gaps of the deck (DeckLocator). */
const startingPileSpread = 8 * 0.05
const startingPilesGap = 0.5

/**
 * The tokens given back to a player, waiting to become ducats or studies (D2): in the discard area of the player, empty
 * during a Conservation (Romain, 18/12/2026), spread over the size of a card.
 */
export class ReturnedTokensLocator extends PileLocator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.PlayerBoard
  getParentItem = playerBoard
  coordinates = { x: turnDiscardX, y: musiciansY, z: 1 }
  radius = { x: 1.5, y: 2.5 }
  /** Not turned: the tokens are cylinders seen with a tilt. */
  maxAngle = 0
}

/**
 * The tokens not used yet, on the left of the board: the Violin tokens on the left, the Lutherie tokens on their right, each in a
 * tidy pile with the number left written on its top token (Ludo, 23/11/2026; see reserveNumber in Material).
 */
export class ReserveLocator extends PileLocator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.PlayerBoard
  getParentItem = playerBoard
  coordinates = { x: leftColumnX, y: reserveY }
  radius = 0.6
  /**
   * No limit: the framework counts the tokens of both piles together, and beyond its default limit of 20 it stopped
   * drawing them all, as none has an x (the piles disappeared once a help dialog had been opened, 10/12/2026).
   */
  limit = undefined
  /** Not turned: the number written on the top token stays straight. */
  maxAngle = 0

  getPileId(item: MaterialItem<PlayerColor, LocationType>, context: ItemCtx) {
    return `${super.getPileId(item, context)}-${context.type}`
  }

  getItemCoordinates(item: MaterialItem<PlayerColor, LocationType>, context: ItemCtx) {
    const { x = 0, y = 0, z = 0 } = super.getItemCoordinates(item, context)
    return { x: x + (context.type === MaterialType.ViolinToken ? -1 : 1) * reserveGap, y, z }
  }
}

/** Half the distance between the pile of Violin tokens and the pile of Lutherie tokens of the reserve: apart and spread, within the width of the column (review of Romain, 10/12/2026). */
const reserveGap = 1.6

// ------------------------------------------------------------------ on the board (% of the board, measured on BGA)

/**
 * An intersection of the sheet music where the note dragged can go: one line up or down, or the place of the note before
 * or after it, which takes its place (review of Romain, 11/12/2026). The drop plays the move of the sheet music, a custom
 * move; the framework shows the area while the note is dragged (NoteTokenDescription.getMoveDropLocations).
 */
class NoteDropDescription extends DropAreaDescription<PlayerColor, MaterialType, LocationType> {
  width = noteDropDiameter
  height = noteDropDiameter
  borderRadius = noteDropDiameter / 2
  /** A golden ring, shown only while the note is dragged: the default shine hardly shows on the parchment (review of Romain, 14/12/2026). */
  extraCss = noteDropArea

  get dropHighlight() {
    return noteDropOver
  }

  isMoveToLocation(move: MaterialMove<PlayerColor, MaterialType, LocationType>, location: Loc, context: Context) {
    return (
      isEqual(getNotePlacement(move), location) ||
      getNoteDestinations(context.rules, move, location.player!).some((destination) => isEqual(destination.location, location))
    )
  }

  canDrop(move: MaterialMove<PlayerColor, MaterialType, LocationType>, location: Loc, context: ItemCtx) {
    if (context.type !== MaterialType.NoteToken) return false
    if (isMoveItemType(MaterialType.NoteToken)(move) && move.itemIndex === context.index) return isEqual(getNotePlacement(move), location)
    return isEqual(getNoteDestination(context.rules, move, context.index), location)
  }

  /** Setup: a click on a place of the sheet music puts a note there (bug report of 21/12/2026). */
  canShortClick(move: MaterialMove<PlayerColor, MaterialType, LocationType>, location: Loc, context: Context) {
    return isNotePlacementClick(context.rules, move, location)
  }

  /** Only a drop plays the move of a note: a long click on the area does not, and the area does not shine out of a drag. */
  canLongClick() {
    return false
  }
}

/** Larger than a note (1.3 cm), for the pointer to find it; the lines of the staff are 1.63 cm apart: the areas never overlap. */
const noteDropDiameter = 1.6

const noteDropArea = css`
  border: 0.12em dashed ${goldLight};
  background-color: rgba(240, 212, 138, 0.45);
  box-shadow:
    0 0 0 0.06em ${woodDark},
    0 0 0.5em 0.1em ${gold};
`

const noteDropOver = css`
  border-style: solid;
  background-color: rgba(255, 216, 74, 0.85);
`

/** The 7 beats (x) and the 5 action lines of the sheet music: the notes go on the intersections. */
export class SheetMusicLocator extends Locator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.PlayerBoard
  getParentItem = playerBoard
  locationDescription = new NoteDropDescription()

  /** Setup: the places where the player can put a note show, to be clicked or to receive a note dragged from the turn discard. */
  getLocations(context: Context) {
    return getNotePlacements(context.rules, context.player)
  }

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
export const studiesLocator = new BoardAreaLocator({ positionOnParent: studiesPosition })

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
  /** Not turned: the tokens are cylinders seen with a tilt. */
  maxAngle = 0
  locationDescription = new HeritageDescription()

  getPositionOnParent(location: Loc) {
    return { x: 88.4, y: heritageY[location.id] }
  }
}
