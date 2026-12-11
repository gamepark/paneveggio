import { css } from '@emotion/react'
import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { countSlots } from '@gamepark/paneveggio/material/CharacterCard'
import { DropAreaDescription, DeckLocator, ItemContext, ListLocator, LocationDescription, Locator, MaterialContext, PileLocator } from '@gamepark/react-game'
import { Location, MaterialItem } from '@gamepark/rules-api'
import {
  ContactsLocator,
  DraftPacketLocator,
  ducatsLocator,
  FirstPlayerLocator,
  HeritageLocator,
  PartnerApprenticesLocator,
  PartnerMusiciansLocator,
  ReserveLocator,
  ReturnedTokensLocator,
  StartingCardsLocator,
  ActivityTrackLocator,
  StradivariusContactsLocator,
  SheetMusicLocator,
  studiesLocator,
  TurnDiscardLocator,
  WoodStockLocator
} from './PlayerAreaLocators'
import { cardHoverTransform } from './CardHover'
import { bandPosition, helpTokensX } from './MasterBoardLayout'
import { MasterBandDescription, MasterCostDescription } from './MasterBoardTexts'
import {
  cardPitch,
  deckCenter,
  masterBoardCenter,
  masterHeight,
  tokenDiameter,
  tokenPileStep,
  cardHeight,
  cardWidth,
  getDisplayedPlayer,
  getSlotY,
  slotX,
  isStacksPanelSlot,
  tablePlayers
} from './TableLayout'
import { StacksPanel } from './StacksPanel'
import { ViolinDrawing } from './ViolinDrawing'
import { TutorialHandLocator } from '../tutorial/TutorialHandLocator'
import { TutorialMarkLocator, TutorialMasterMarkLocator } from '../tutorial/TutorialMarkLocator'

/**
 * The 4 musicians of the Master Luthier board, on its illustration, each one above its column of the green band
 * (columns between the lines at 28.44, 49.89 and 71.33 % of the width, measured on BGA).
 */
const masterSlotX: Record<number, number> = { 1: 17.72, 2: 39.17, 3: 60.61, 4: 82.06 }

class MasterMusicianLocator extends Locator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.MasterBoard
  /** The extra cost of the column, under the card (MasterBoardTexts). */
  locationDescription = new MasterCostDescription()

  getPositionOnParent(location: Location<PlayerColor, LocationType>) {
    return { x: masterSlotX[location.id], y: 32 }
  }

  getHoverTransform(item: MaterialItem<PlayerColor, LocationType>, context: ItemContext<PlayerColor, MaterialType, LocationType>) {
    return cardHoverTransform(item, context)
  }
}

/**
 * The help area of the Master Luthier board: the brown band at the bottom, with its texts (MasterBoardTexts); the tokens
 * blocked there are piled on its left.
 */
class HelpAreaLocator extends PileLocator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.MasterBoard
  positionOnParent = bandPosition
  radius = 0.12
  maxAngle = 0
  locationDescription = new MasterBandDescription()

  /** One tidy pile per player, its number written on the top token, as the ducats and studies (Ludo, 20/11/2026). */
  getPileId(item: MaterialItem<PlayerColor, LocationType>, context: ItemContext<PlayerColor, MaterialType, LocationType>) {
    return `${super.getPileId(item, context)}-${item.id}`
  }

  getItemCoordinates(item: MaterialItem<PlayerColor, LocationType>, context: ItemContext<PlayerColor, MaterialType, LocationType>) {
    const { x = 0, y = 0, z = 0 } = super.getItemCoordinates(item, context)
    const players = tablePlayers(context.rules)
    const seat = players.indexOf(item.id as PlayerColor)
    return { x: x + helpTokensX + (seat - (players.length - 1) / 2) * helpPilePitch, y, z }
  }
}

const helpPilePitch = 1.6

/**
 * A free slot where a wood can be dropped (Crafting): a round drop area, shown by the framework while a wood that can go
 * there is dragged (the card does not declare it). The button of the slot is next to it, on the card (CharacterCardDescription).
 */
class MusicianSlotDescription extends DropAreaDescription<PlayerColor, MaterialType, LocationType> {
  width = tokenDiameter
  height = tokenDiameter
  borderRadius = tokenDiameter / 2
}

/** A violin on a musician card is on the circle of its slot (slotX and getSlotY in TableLayout). */
class MusicianSlotLocator extends Locator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.CharacterCard
  locationDescription = new MusicianSlotDescription()

  getPositionOnParent(location: Location<PlayerColor, LocationType>, context: ItemContext<PlayerColor, MaterialType, LocationType>) {
    if (isStacksPanelSlot(location.id)) return { x: 50, y: 50 }
    const total = countSlots(context.rules.material(MaterialType.CharacterCard).getItem<number>(location.parent!).id)
    return { x: slotX, y: getSlotY(location.id as number, total) }
  }

  /**
   * A free slot is a drop area; a slot with a violin has a drawing of it printed on the card (ViolinDrawing). The panel
   * of the violins of the card (StacksPanel) is a pseudo slot, centred on the card.
   */
  getLocationDescription(location: Location<PlayerColor, LocationType>, context: MaterialContext<PlayerColor, MaterialType, LocationType>) {
    if (isStacksPanelSlot(location.id)) return stacksPanelDescription
    const taken = context.rules.material(MaterialType.ViolinToken).location(LocationType.MusicianSlot).parent(location.parent).locationId(location.id).length
    return taken ? violinDrawingDescription : this.locationDescription
  }
}

class ViolinDrawingDescription extends LocationDescription<PlayerColor, MaterialType, LocationType> {
  width = tokenDiameter
  height = tokenDiameter
  extraCss = css`
    pointer-events: none;
  `
  content = ViolinDrawing
}

const violinDrawingDescription = new ViolinDrawingDescription()

class OnViolinDropDescription extends DropAreaDescription<PlayerColor, MaterialType, LocationType> {
  width = tokenDiameter
  height = tokenDiameter
  borderRadius = tokenDiameter / 2
}

class StacksPanelDescription extends LocationDescription<PlayerColor, MaterialType, LocationType> {
  width = cardWidth
  height = cardHeight
  extraCss = css`
    pointer-events: none;
  `
  content = StacksPanel
}

const stacksPanelDescription = new StacksPanelDescription()

/** Rameau n°23: the token lies on its note. */
class OnNoteLocator extends Locator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.NoteToken
  coordinates = { y: -tokenPileStep, z: 0.1 }
}

/** A Lutherie token on a Violin token: each one a little higher, so that the pile shows its height. */
class OnViolinLocator extends Locator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.ViolinToken
  /** A violin on a musician is a drop area for a token of the reserve (Restoration); the violin has a button too. */
  locationDescription = new OnViolinDropDescription()

  getLocations(context: ItemContext<PlayerColor, MaterialType, LocationType>) {
    const violin = context.rules.material(MaterialType.ViolinToken).getItem(context.index)
    return violin?.location.type === LocationType.MusicianSlot ? [{ type: LocationType.OnViolin, parent: context.index }] : []
  }

  /**
   * The pile of a violin on a musician is the one of the wood it comes from (review of Romain, 04/12/2026). The place of a token
   * does not depend on the number of tokens: the others stay still while one comes or goes.
   */
  getItemCoordinates(item: MaterialItem<PlayerColor, LocationType>) {
    const x = item.location.x ?? 0
    return { y: -tokenPileStep * (x + 1), z: 0.1 * (x + 1) }
  }
}

export const Locators: Partial<Record<LocationType, Locator<PlayerColor, MaterialType, LocationType>>> = {
  [LocationType.MasterBoard]: new Locator({ coordinates: masterBoardCenter }),
  [LocationType.MasterMusician]: new MasterMusicianLocator(),
  [LocationType.HelpArea]: new HelpAreaLocator(),
  [LocationType.Deck]: new DeckLocator({ coordinates: deckCenter }),
  // Setup only: the starting cards and the starting musicians, in a row on the Master Luthier board.
  [LocationType.StartingCards]: new StartingCardsLocator(),
  [LocationType.StartingMusicians]: new ListLocator({ coordinates: { x: masterBoardCenter.x - 2 * cardPitch, y: masterBoardCenter.y - masterHeight / 2 + 4.5 }, gap: { x: cardPitch } }),
  [LocationType.PlayerBoard]: new Locator(),
  [LocationType.FirstPlayer]: new FirstPlayerLocator(),
  // The hand of the player, lowered during the steps of the tutorial that show the help printed under it
  [LocationType.PlayerHand]: new TutorialHandLocator(),
  [LocationType.DraftPacket]: new DraftPacketLocator(),
  [LocationType.Contacts]: new ContactsLocator(),
  [LocationType.TurnDiscard]: new TurnDiscardLocator(),
  [LocationType.PartnerMusicians]: new PartnerMusiciansLocator(),
  [LocationType.PartnerApprentices]: new PartnerApprenticesLocator(),
  [LocationType.Reserve]: new ReserveLocator(),
  [LocationType.ReturnedTokens]: new ReturnedTokensLocator(),
  [LocationType.SheetMusic]: new SheetMusicLocator(),
  [LocationType.Ducats]: ducatsLocator,
  [LocationType.Studies]: studiesLocator,
  [LocationType.WoodStock]: new WoodStockLocator(),
  [LocationType.Heritage]: new HeritageLocator(),
  [LocationType.MusicianSlot]: new MusicianSlotLocator(),
  [LocationType.OnViolin]: new OnViolinLocator(),
  [LocationType.OnNote]: new OnNoteLocator(),
  [LocationType.ActivityTrack]: new ActivityTrackLocator(),
  [LocationType.StradivariusContacts]: new StradivariusContactsLocator(),
  [LocationType.TutorialMark]: new TutorialMarkLocator(),
  [LocationType.TutorialMasterMark]: new TutorialMasterMarkLocator()
}

/** Every player area lies on the same spots: what belongs to a player who is not displayed is hidden, with what is placed on it. */
for (const locator of Object.values(Locators)) {
  if (locator.parentItemType !== MaterialType.PlayerBoard) continue
  const hide = locator.hide.bind(locator)
  locator.hide = (item, context) => {
    const { player } = item.location
    return (player !== undefined && player !== getDisplayedPlayer(context.rules, context.player)) || hide(item, context)
  }
}
