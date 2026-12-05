import { css, keyframes } from '@emotion/react'
import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { BEATS, SheetMusic } from '@gamepark/paneveggio/logic/SheetMusic'
import { apprentices, countSlots } from '@gamepark/paneveggio/material/CharacterCard'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { Memory } from '@gamepark/paneveggio/material/Memory'
import { RuleId } from '@gamepark/paneveggio/rules/RuleId'
import { Task } from '@gamepark/paneveggio/rules/Task'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { BoardDescription, CardDescription, ItemContext, MaterialContext, MaterialDescription, SoundKit, TokenDescription } from '@gamepark/react-game'
import { CustomMoveType, NoteMove, NoteMoveType, Resource } from '@gamepark/paneveggio/material/CustomMoveType'
import { isCustomMoveType, isMoveItemType, MaterialItem, MaterialMove } from '@gamepark/rules-api'
import { createElement, Fragment } from 'react'
import { bandPosition } from '../locators/MasterBoardLayout'
import { BoardOwner } from './BoardOwner'
import { CardButton } from './CardButton'
import { CardMenu } from './CardMenu'
import { CharacterCardHelp } from './CharacterCardHelp'
import { getCardAction } from './getCardAction'
import { HelpMenu } from './HelpMenu'
import { FirstPlayerCardHelp, LutherieTokenHelp, MasterBoardHelp, NoteTokenHelp, PlayerBoardHelp, StartingCardHelp, ViolinTokenHelp } from './MaterialHelps'
import { NoteMenu, ShiftMenu } from './NoteMenu'
import { getSelected, isSelected } from './selection'
import { WoodMenu } from './WoodMenu'
import {
  CardBack,
  characterImagesEn,
  characterImagesFr,
  FirstPlayerCard,
  lutherieImages,
  MasterBoard,
  Note,
  PlayerBoardEn,
  PlayerBoardFr,
  soloBoardsEn,
  soloBoardsFr,
  startingImagesEn,
  startingImagesFr,
  violinImages
} from '../images/Images'
import { isMusicianTarget, isOnRightOfTable } from '../locators/CardHover'
import {
  boardHeight,
  boardWidth,
  cardHeight,
  cardRadius,
  cardWidth,
  getDisplayedPlayer,
  masterHeight,
  masterWidth,
  playerBoardItem,
  stacksPanelClass,
  stacksPanelLeftSlot,
  stacksPanelSlot,
  tokenImageSize
} from '../locators/TableLayout'
import { stradivarius } from '@gamepark/paneveggio/logic/Solo'

/**
 * The English images are the default ones, shown in every language but French (decision of 09/11/2026 on BGA):
 * the publisher only made the cards and the player board in French and English.
 */

/** A Character card: 57 × 87 mm. */
class CharacterCardDescription extends CardDescription<PlayerColor, MaterialType, LocationType, number> {
  width = cardWidth
  height = cardHeight
  borderRadius = cardRadius
  images = characterImagesEn
  backImage = CardBack
  /** The violins on a musician and the piles of their Lutherie tokens (as on BGA). */
  help = CharacterCardHelp

  /**
   * The slots of a musician in play (partner or on the Master Luthier board): a free slot is where a wood can be put when
   * crafting (the framework only shows the drop areas an item declares); a slot with a violin has a drawing of it printed
   * on the card, so that the card shows its violins when it grows under the pointer (MusicianSlotLocator).
   */
  getLocations(item: MaterialItem<PlayerColor, LocationType, number>, context: ItemContext<PlayerColor, MaterialType, LocationType>) {
    if (item.id === undefined || (item.location.type !== LocationType.PartnerMusicians && item.location.type !== LocationType.MasterMusician)) return []
    const slots = Array.from({ length: countSlots(item.id) }, (_, slot) => ({ type: LocationType.MusicianSlot, parent: context.index, id: slot }))
    const violins = context.rules.material(MaterialType.ViolinToken).location(LocationType.MusicianSlot).parent(context.index).length
    // The panel of its violins, shown next to the card when it grows under the pointer (StacksPanel).
    if (violins && !isMusicianTarget(context)) {
      const id = isOnRightOfTable(item, context) ? stacksPanelLeftSlot : stacksPanelSlot
      slots.push({ type: LocationType.MusicianSlot, parent: context.index, id })
    }
    return slots
  }

  /**
   * The panel of the violins of the card shows while the card is under the pointer: the framework detects the hover on
   * the wrapper of the item, its parent.
   */
  getItemExtraCss(item: MaterialItem<PlayerColor, LocationType, number>) {
    return [
      css`
        *:hover > & .${stacksPanelClass} {
          display: block;
        }
      `,
      isSelected(item) && selectedCardGlow
    ]
  }

  /**
   * A card with several destinations (a discard to spread on a pile of Contacts, a card of the hand to swap with a
   * Contact of an opponent): a click selects it (the framework selects an item that has a menu), then a click on a pile
   * puts it there (Ludo, 20/11/2026).
   */
  getItemMenu(item: MaterialItem<PlayerColor, LocationType, number>, context: ItemContext<PlayerColor, MaterialType, LocationType>, legalMoves: MaterialMove[]) {
    if (countOwnMoves(legalMoves, context.index) > 1) return createElement(CardMenu)
    const from = item.location.type
    const draw = legalMoves.find(isCustomMoveType(CustomMoveType.DrawCards))
    const move = legalMoves.find((move) => getCardAction(move, context.index, from))
    if (!move && draw && from === LocationType.Deck) {
      const top = context.rules.material(MaterialType.CharacterCard).location(LocationType.Deck).maxBy((card) => card.location.x!).getIndex()
      return top === context.index ? createElement(CardButton, { move: draw, action: 'draw' }) : undefined
    }
    if (!move) return undefined
    const crowded = from === LocationType.PlayerHand && context.rules.material(MaterialType.CharacterCard).location(from).player(item.location.player).length > 5
    return createElement(CardButton, { move, action: getCardAction(move, context.index, from)!, crowded, raised: crowded && item.location.x! % 2 === 1 })
  }

  /** The button of a card always shows; the label of a card with several destinations, only once it is selected. */
  isMenuAlwaysVisible(item: MaterialItem<PlayerColor, LocationType, number>, context: ItemContext<PlayerColor, MaterialType, LocationType>) {
    if (item.location.type !== LocationType.PlayerHand && item.location.type !== LocationType.TurnDiscard) return true
    return !isPlayerTurn(context) || countOwnMoves(context.rules.getLegalMoves(context.player), context.index) <= 1
  }

  /**
   * A click on a card plays its move when it has only one (Ludo, 19/11/2026: "il faudrait simplement cliquer dessus et
   * elles se positionnent seules"): a card of the hand goes to the partners or to the discard, a partner is taken back,
   * a card is chosen. With several destinations (the piles of Contacts…), the card is dragged; the framework only plays
   * a click when one move matches. Without a move, a click opens the help of the card.
   */
  canShortClick(move: MaterialMove, context: ItemContext<PlayerColor, MaterialType, LocationType>) {
    if (isMoveItemType(MaterialType.CharacterCard)(move)) {
      if (move.itemIndex === context.index) return true
      // The top card of a pile of Contacts: a click on it puts there the card selected before, or the only card that can go
      // (the framework plays the click only when one move matches).
      if (!isOnTopOfPile(move, context)) return false
      const selected = getSelected(context.rules, MaterialType.CharacterCard).getIndexes()
      return !selected.length || selected.includes(move.itemIndex)
    }
    // Mulligan: a click on the draw pile draws, as the button of the header does (Ludo, 20/11/2026). Relation: it takes the card.
    if (isCustomMoveType(CustomMoveType.DrawCards)(move)) return context.rules.game.rule?.id === RuleId.Mulligan && context.rules.material(MaterialType.CharacterCard).getItem(context.index).location.type === LocationType.Deck
    return (isCustomMoveType(CustomMoveType.TakeBack)(move) || isCustomMoveType(CustomMoveType.ChooseCard)(move)) && move.data === context.index
  }
}

const countOwnMoves = (moves: MaterialMove[], card: number) =>
  moves.filter((move) => isMoveItemType(MaterialType.CharacterCard)(move) && move.itemIndex === card).length

/**
 * Is the card clicked the top card of the pile of Contacts where the move puts a card, or in solo the card of the line of
 * Stradivarius whose place the move takes?
 */
const isOnTopOfPile = (move: MaterialMove, context: ItemContext<PlayerColor, MaterialType, LocationType>) => {
  if (!isMoveItemType(MaterialType.CharacterCard)(move)) return false
  const { location } = context.rules.material(MaterialType.CharacterCard).getItem(context.index)
  if (move.location.type === LocationType.StradivariusContacts) {
    return location.type === LocationType.StradivariusContacts && location.player === move.location.player && location.x === move.location.x
  }
  if (move.location.type !== LocationType.Contacts) return false
  return location.type === LocationType.Contacts && location.player === move.location.player && location.id === move.location.id && location.x === 0
}

class FrenchCharacterCardDescription extends CharacterCardDescription {
  images = characterImagesFr
}

/** A starting card (RULES p. 6), for the setup "Players choose". */
class StartingCardDescription extends CardDescription<PlayerColor, MaterialType, LocationType> {
  help = StartingCardHelp
  width = cardWidth
  height = cardHeight
  borderRadius = cardRadius
  images = startingImagesEn

  /** Choose a starting deck with a click on its card. */
  canShortClick(move: MaterialMove, context: ItemContext<PlayerColor, MaterialType, LocationType>) {
    return isMoveItemType(MaterialType.StartingCard)(move) && move.itemIndex === context.index
  }
}

class FrenchStartingCardDescription extends StartingCardDescription {
  images = startingImagesFr
}

class FirstPlayerCardDescription extends CardDescription<PlayerColor, MaterialType, LocationType> {
  help = FirstPlayerCardHelp
  width = cardWidth
  height = cardHeight
  borderRadius = cardRadius
  image = FirstPlayerCard
}

/** A player board, 29 × 21 cm: the one of the player displayed. */
class PlayerBoardDescription extends BoardDescription<PlayerColor, MaterialType, LocationType> {
  help = PlayerBoardHelp
  width = boardWidth
  height = boardHeight
  image = PlayerBoardEn
  /** Solo: the board of Stradivarius is the one of his level, its id. */
  images = soloBoardsEn

  getStaticItems(context: MaterialContext<PlayerColor, MaterialType, LocationType>) {
    return [playerBoardItem(context.rules, getDisplayedPlayer(context.rules, context.player))]
  }

  isMenuAlwaysVisible() {
    return true
  }

  /**
   * The 4 piles of Contacts above the board: drop areas for a discard or a swapped card (ContactsLocator). Solo: each card
   * of the line of Contacts of Stradivarius, where a card of the hand is swapped [S14].
   */
  getLocations(item: MaterialItem<PlayerColor, LocationType>, context: ItemContext<PlayerColor, MaterialType, LocationType>) {
    const player = item.location.player
    if (player === stradivarius(context.rules.game)) {
      return context.rules
        .material(MaterialType.CharacterCard)
        .location(LocationType.StradivariusContacts)
        .player(player)
        .getItems()
        .map((card) => ({ type: LocationType.StradivariusContacts, player, x: card.location.x }))
    }
    return [1, 2, 3, 4].map((id) => ({ type: LocationType.Contacts, player, id }))
  }

  /**
   * The name of the owner on the board, to know at once whose board is displayed (Ludo, 20/11/2026); on the board of
   * the player, the shifts of the whole sheet music (RULES p. 9), on each side of the staff.
   */
  getItemMenu(item: MaterialItem<PlayerColor, LocationType>, context: ItemContext<PlayerColor, MaterialType, LocationType>, legalMoves: MaterialMove[]) {
    const player = item.location.player!
    const name = createElement(BoardOwner, { player, help: this.displayHelp(item, context) })
    if (player !== context.player) return name
    const moves = legalMoves.filter(isCustomMoveType<CustomMoveType, NoteMove>(CustomMoveType.MoveNote))
    const left = moves.find((move) => move.data?.type === NoteMoveType.ShiftLeft)
    const right = moves.find((move) => move.data?.type === NoteMoveType.ShiftRight)
    return createElement(Fragment, null, name, (left || right) && createElement(ShiftMenu, { left, right }))
  }
}

class FrenchPlayerBoardDescription extends PlayerBoardDescription {
  image = PlayerBoardFr
  images = soloBoardsFr
}

/** The Master Luthier board: its illustration without text, at its true proportions (decision of 19/11/2026). */
class MasterBoardDescription extends BoardDescription<PlayerColor, MaterialType, LocationType> {
  help = MasterBoardHelp
  width = masterWidth
  height = masterHeight
  image = MasterBoard
  staticItem = { location: { type: LocationType.MasterBoard } }
  /** The extra costs and the texts of the help area are drawn on the board (MasterBoardTexts). */
  locations = [1, 2, 3, 4].map((id) => ({ type: LocationType.MasterMusician, id })).concat({ type: LocationType.HelpArea, id: 0 })

  isMenuAlwaysVisible() {
    return true
  }

  /** The help of the Master Luthier is asked on its help area (bottom left of the board, see Locators). */
  getItemMenu(_item: MaterialItem<PlayerColor, LocationType>, _context: ItemContext<PlayerColor, MaterialType, LocationType>, legalMoves: MaterialMove[]) {
    const moves = legalMoves.filter(isCustomMoveType<CustomMoveType, Resource>(CustomMoveType.AskForHelp))
    if (!moves.length) return undefined
    const y = masterHeight * (bandPosition.y / 100 - 0.5)
    return createElement(HelpMenu, { moves, y })
  }
}

const pulse = keyframes`
  from {
    filter: drop-shadow(0 0 0.1em #ffd84a) drop-shadow(0 0 0.1em #ffd84a);
  }
  to {
    filter: drop-shadow(0 0 0.35em #ffd84a) drop-shadow(0 0 0.2em #ffd84a);
  }
`
const tokenGlow = css`
  animation: ${pulse} 0.8s ease-in-out infinite alternate;
`

/** The tokens are wooden discs drawn with their shadow (app/src/images/README.md). */
abstract class WoodenTokenDescription<Id = PlayerColor> extends TokenDescription<PlayerColor, MaterialType, LocationType, Id> {
  width = tokenImageSize
  height = tokenImageSize
  transparency = true
  soundKit = SoundKit.Wood

  /** A small disc hardly shows the default shine: a golden halo pulses around it. */
  getHighlightCss(itemId: Id, image?: string) {
    return [super.getHighlightCss(itemId, image), tokenGlow]
  }
}

class NoteTokenDescription extends WoodenTokenDescription<undefined> {
  help = NoteTokenHelp
  image = Note

  /** A click on a note of the player shows its moves (up, down, swap), when the sheet music can change. */
  getItemMenu(item: MaterialItem<PlayerColor, LocationType>, _context: ItemContext<PlayerColor, MaterialType, LocationType>, legalMoves: MaterialMove[]) {
    if (item.location.type !== LocationType.SheetMusic) return undefined
    const beat = item.location.x!
    // Its moves, and the swap with the note before it, which is the swap of that note with the next one.
    const previous = (beat + BEATS - 1) % BEATS
    const moves = legalMoves
      .filter(isCustomMoveType<CustomMoveType, NoteMove>(CustomMoveType.MoveNote))
      .filter((move) => move.data?.beat === beat || (move.data?.type === NoteMoveType.Swap && move.data.beat === previous))
    return moves.length ? createElement(NoteMenu, { beat, moves }) : undefined
  }

  /** Rameau n°23: a click on a note puts a study on it (Ludo, 23/11/2026: a study could not be put on a note). */
  canShortClick(move: MaterialMove, context: ItemContext<PlayerColor, MaterialType, LocationType>) {
    return isStudyOnNote(move, context.index)
  }

  /**
   * The notes of the action being played shine, so that everyone sees where the turn is on the sheet music. Rameau
   * n°23: the notes where a study can be put shine.
   */
  highlight(item: MaterialItem<PlayerColor, LocationType>, context: ItemContext<PlayerColor, MaterialType, LocationType>) {
    if (isPlayerTurn(context) && context.rules.getLegalMoves(context.player).some((move) => isStudyOnNote(move, context.index))) return true
    if (showsApprentice(item, context)) return true
    const task = context.rules.remind<Task[] | undefined>(Memory.Tasks)?.[0]
    if (task?.rule !== RuleId.PlayAction || item.location.type !== LocationType.SheetMusic || item.location.player !== task.player) return undefined
    return task.beats?.includes(item.location.x!) || undefined
  }
}

/**
 * Tutorial: the notes that allow an apprentice of the hand to be trained shine during the Conservation (review of Romain,
 * 04/12/2026: "il faudrait mettre en avant sur la partition pourquoi c'est le cas").
 */
const showsApprentice = (note: MaterialItem<PlayerColor, LocationType>, { rules, player }: ItemContext<PlayerColor, MaterialType, LocationType>) => {
  if (!rules.game.tutorial || rules.game.rule?.id !== RuleId.Conservation || player === undefined || rules.game.rule.player !== player) return false
  if (note.location.type !== LocationType.SheetMusic || note.location.player !== player) return false
  const sheetMusic = new SheetMusic(rules, player)
  return rules
    .material(MaterialType.CharacterCard)
    .location(LocationType.PlayerHand)
    .player(player)
    .getItems<number>()
    .some(({ id }) => apprentices[id] && sheetMusic.patternBeats(apprentices[id].pattern).includes(note.location.x!))
}

const isStudyOnNote = (move: MaterialMove, note: number) =>
  isMoveItemType(MaterialType.LutherieToken)(move) && move.location.type === LocationType.OnNote && move.location.parent === note

const isPlayerTurn = (context: MaterialContext<PlayerColor, MaterialType, LocationType>): context is MaterialContext<PlayerColor, MaterialType, LocationType> & { player: PlayerColor } =>
  context.player !== undefined && context.rules.isTurnToPlay(context.player)

/**
 * A number written inside a token (Ludo, 20/11/2026): the size of the pile of ducats or studies, the quality of a wood.
 * It is written on the token on top of the pile only, so it moves with the pile and nothing hides it.
 */
const tokenNumber = (value: number) => css`
  &::after {
    content: '${value}';
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: 0.8em;
    font-weight: bold;
    text-shadow:
      0 0 0.1em black,
      0 0 0.25em black;
    pointer-events: none;
  }
`

type TokenContext = ItemContext<PlayerColor, MaterialType, LocationType>

/** The quality of a wood of the stock: its Violin token and the Lutherie tokens on it (RULES p. 10). */
const woodQuality = (context: TokenContext, violin: number) =>
  1 + context.rules.material(MaterialType.LutherieToken).location(LocationType.OnViolin).parent(violin).length

/** A token put on this violin: a Restoration. */
const isRestoration = (move: MaterialMove, violin: number) =>
  isMoveItemType(MaterialType.LutherieToken)(move) && move.location.type === LocationType.OnViolin && move.location.parent === violin

/**
 * Collectors n°33 and n°36 (RecycleHeritage): a click on a violin of the Heritage puts it back in the reserve (Ludo,
 * 23/11/2026: the effect could not be played, the reserve is no drop area).
 */
const isBackToReserve = (move: MaterialMove, violin: number) =>
  isMoveItemType(MaterialType.ViolinToken)(move) && move.itemIndex === violin && move.location.type === LocationType.Reserve

/**
 * A valorization of a violin of the Heritage: with a single level it can reach, a click on it is enough; with several
 * (Geminiani n°70), the framework plays no click and the violin is dragged onto the level (HeritageLocator).
 */
const isValorization = (move: MaterialMove, violin: number) =>
  isMoveItemType(MaterialType.ViolinToken)(move) && move.itemIndex === violin && move.location.type === LocationType.Heritage

/**
 * A click on a violin plays its move: a token put on it (Restoration), the violin put back in the reserve, or the violin
 * valorized.
 */
const isViolinClick = (move: MaterialMove, violin: number) =>
  isRestoration(move, violin) || isBackToReserve(move, violin) || isValorization(move, violin)

class ViolinTokenDescription extends WoodenTokenDescription {
  help = ViolinTokenHelp
  images = violinImages
  /** Shown on the card in the help of a musician, with their Lutherie tokens. */
  displayInParentItemHelp = true

  /**
   * Restoration (RULES p. 13): a click on a violin puts a token of the reserve on it. Collectors n°33 and n°36: a click
   * on a violin of the Heritage puts it back in the reserve.
   */
  canShortClick(move: MaterialMove, context: TokenContext) {
    return isViolinClick(move, context.index)
  }

  /** The violins that can be clicked now shine. */
  highlight(_item: MaterialItem<PlayerColor, LocationType>, context: TokenContext) {
    if (context.player === undefined || !context.rules.isTurnToPlay(context.player)) return undefined
    return context.rules.getLegalMoves(context.player).some((move) => isViolinClick(move, context.index)) || undefined
  }

  /**
   * A wood or a violin without Lutherie token shows its quality, 1; with tokens, the top one shows it. A selected wood shines.
   */
  getItemExtraCss(item: MaterialItem<PlayerColor, LocationType>, context: TokenContext) {
    if (item.location.type === LocationType.Reserve) return reserveNumber(item, context)
    const quality = woodQuality(context, context.index)
    const number =
      (item.location.type === LocationType.WoodStock || item.location.type === LocationType.MusicianSlot) && quality === 1 ? tokenNumber(quality) : undefined
    return [number, isSelected(item) && selectedGlow]
  }

  /**
   * During a Crafting with several woods that can go, a click on a wood selects it (the framework selects an item that
   * has a menu); then a click on a free slot sends it there (MusicianSlotDescription).
   */
  getItemMenu(item: MaterialItem<PlayerColor, LocationType>, context: TokenContext, legalMoves: MaterialMove[]) {
    if (item.location.type !== LocationType.WoodStock) return undefined
    const woods = new Set(
      legalMoves.filter((move) => isMoveItemType(MaterialType.ViolinToken)(move) && move.location.type === LocationType.MusicianSlot).map((move) => (move as { itemIndex: number }).itemIndex)
    )
    return woods.size > 1 && woods.has(context.index) ? createElement(WoodMenu) : undefined
  }
}

const selectedGlow = css`
  filter: drop-shadow(0 0 0.15em #ffd84a) drop-shadow(0 0 0.15em #ffd84a);
`

/** Inside the card: a filter on the card itself would flatten it, and keep it under its neighbours when it grows under the pointer. */
const selectedCardGlow = css`
  > * {
    filter: drop-shadow(0 0 0.15em #ffd84a) drop-shadow(0 0 0.15em #ffd84a);
  }
`

class LutherieTokenDescription extends WoodenTokenDescription {
  help = LutherieTokenHelp
  images = lutherieImages
  displayInParentItemHelp = true

  /**
   * A click on a token puts it back in the reserve, the reserve being no drop area (Ludo, 23/11/2026: lack of tokens,
   * Apprentice n°60, payment of a valorization): the token on top of a wood or a violin, or any token of the pile of the
   * ducats or the studies, which gives one of them.
   */
  canShortClick(move: MaterialMove, context: TokenContext) {
    return isBackToReserveFromPile(move, context)
  }

  /** The tokens that a click puts back in the reserve shine, and the top of the violins that can be clicked, which it hides. */
  highlight(item: MaterialItem<PlayerColor, LocationType>, context: TokenContext) {
    if (!isPlayerTurn(context)) return undefined
    const { type, parent, x } = item.location
    const violin = type === LocationType.OnViolin && x === woodQuality(context, parent!) - 2 ? parent : undefined
    return (
      context.rules.getLegalMoves(context.player).some((move) => isBackToReserveFromPile(move, context) || (violin !== undefined && isViolinClick(move, violin))) ||
      undefined
    )
  }

  /** The top token of the ducats or the studies shows their number; the top token of a wood or a violin shows its quality. */
  getItemExtraCss(item: MaterialItem<PlayerColor, LocationType>, context: TokenContext) {
    const { type, player, parent, x } = item.location
    const tokens = context.rules.material(MaterialType.LutherieToken)
    if (type === LocationType.Ducats || type === LocationType.Studies || type === LocationType.HelpArea) {
      const pile = (type === LocationType.HelpArea ? tokens.location(type).id(item.id) : tokens.location(type).player(player)).getIndexes()
      return context.index === Math.max(...pile) ? tokenNumber(pile.length) : undefined
    }
    if (type === LocationType.Reserve) return reserveNumber(item, context)
    if (type === LocationType.OnViolin) {
      const quality = woodQuality(context, parent!)
      const number = x === quality - 2 ? tokenNumber(quality) : undefined
      return [number, !canMove(context) && clickThrough]
    }
    return undefined
  }
}

/**
 * The reserve of a player: one tidy pile of Violin tokens and one of Lutherie tokens, the number of tokens left written
 * on the top token of each (Ludo, 23/11/2026).
 */
const reserveNumber = (item: MaterialItem<PlayerColor, LocationType>, context: TokenContext) => {
  const pile = context.rules.material(context.type).location(LocationType.Reserve).player(item.location.player).getIndexes()
  return context.index === Math.max(...pile) ? tokenNumber(pile.length) : undefined
}

/** A move of a Lutherie token back to the reserve: this token, or another token of the same pile of ducats or studies. */
const isBackToReserveFromPile = (move: MaterialMove, context: TokenContext) => {
  if (!isMoveItemType(MaterialType.LutherieToken)(move) || move.location.type !== LocationType.Reserve) return false
  if (move.itemIndex === context.index) return true
  const tokens = context.rules.material(MaterialType.LutherieToken)
  const clicked = tokens.getItem(context.index).location
  const moved = tokens.getItem(move.itemIndex).location
  return (clicked.type === LocationType.Ducats || clicked.type === LocationType.Studies) && moved.type === clicked.type && moved.player === clicked.player
}

/**
 * A Lutherie token on a wood or a violin lets the clicks through to its Violin token (to choose the wood to craft with,
 * to drag it), unless it can be moved itself (taken back when the player lacks tokens, RULES p. 7).
 */
const canMove = (context: TokenContext) =>
  context.player !== undefined &&
  context.rules.isTurnToPlay(context.player) &&
  context.rules.getLegalMoves(context.player).some((move) => isMoveItemType(MaterialType.LutherieToken)(move) && move.itemIndex === context.index)

const clickThrough = css`
  pointer-events: none;
`

export const Material: Partial<Record<MaterialType, MaterialDescription>> = {
  [MaterialType.MasterBoard]: new MasterBoardDescription(),
  [MaterialType.PlayerBoard]: new PlayerBoardDescription(),
  [MaterialType.CharacterCard]: new CharacterCardDescription(),
  [MaterialType.StartingCard]: new StartingCardDescription(),
  [MaterialType.FirstPlayerCard]: new FirstPlayerCardDescription(),
  [MaterialType.NoteToken]: new NoteTokenDescription(),
  [MaterialType.ViolinToken]: new ViolinTokenDescription(),
  [MaterialType.LutherieToken]: new LutherieTokenDescription()
}

export const materialI18n: Record<string, Partial<Record<MaterialType, MaterialDescription>>> = {
  fr: {
    [MaterialType.PlayerBoard]: new FrenchPlayerBoardDescription(),
    [MaterialType.CharacterCard]: new FrenchCharacterCardDescription(),
    [MaterialType.StartingCard]: new FrenchStartingCardDescription()
  }
}
