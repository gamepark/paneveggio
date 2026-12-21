import { css, keyframes } from '@emotion/react'
import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { BEATS, SheetMusic } from '@gamepark/paneveggio/logic/SheetMusic'
import { apprentices, countSlots } from '@gamepark/paneveggio/material/CharacterCard'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { Memory } from '@gamepark/paneveggio/material/Memory'
import { UseApprentice } from '@gamepark/paneveggio/rules/PlayActionRule'
import { RuleId } from '@gamepark/paneveggio/rules/RuleId'
import { faAnglesDown, faAnglesUp, faPlus, faRotateLeft } from '@fortawesome/free-solid-svg-icons'
import { Task } from '@gamepark/paneveggio/rules/Task'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { BoardDescription, CardDescription, ItemContext, MaterialContext, MaterialDescription, SoundKit, TokenDescription } from '@gamepark/react-game'
import { CustomMoveType, NoteMove, NoteMoveType, Resource } from '@gamepark/paneveggio/material/CustomMoveType'
import { isCustomMoveType, isDeleteItemType, isMoveItemType, MaterialItem, MaterialMove } from '@gamepark/rules-api'
import { createElement, Fragment } from 'react'
import { bandPosition } from '../locators/MasterBoardLayout'
import { SequenceButtons } from './BoardActions'
import { BoardCorner } from './BoardCorner'
import { CardAction, CardMenu, PlaceButton, SlotButton, slotButtonReach, slotButtonSize } from './CardMenu'
import { CharacterCardHelp } from './CharacterCardHelp'
import { getCardAction } from './getCardAction'
import { HelpMenu } from './HelpMenu'
import { MenuButton } from './MenuButton'
import { FirstPlayerCardHelp, LutherieTokenHelp, MasterBoardHelp, NoteTokenHelp, PlayerBoardHelp, StartingCardHelp, ViolinTokenHelp } from './MaterialHelps'
import { NoteMenu, ShiftMenu } from './NoteMenu'
import { getNoteDestination, getNotePlacement } from './noteMoves'
import { getCurrentPlacements, getPlacements, isSelected, needsSelection } from './selection'
import {
  ActionRestoration,
  CardBack,
  characterImagesEn,
  Ducat,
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
  Study,
  violinImages
} from '../images/Images'
import { isMusicianTarget, isOnRightOfTable } from '../locators/CardHover'
import {
  boardHeight,
  boardWidth,
  cardHeight,
  cardRadius,
  cardWidth,
  contactsY,
  getSlotY,
  slotX,
  tokenDiameter,
  areDiscardsCrowded,
  contactX,
  cylinderImageHeight,
  cylinderImageWidth,
  getDisplayedPlayer,
  masterHeight,
  masterWidth,
  playerBoardItem,
  stacksPanelClass,
  stacksPanelLeftSlot,
  stacksPanelSlot,
  studiesPosition,
  tokenPileStep
} from '../locators/TableLayout'
import { stradivarius } from '@gamepark/paneveggio/logic/Solo'
import { isFocusAwayFromNotes } from '../tutorial/tutorialFocus'
import { markArea, TutorialMark } from '../tutorial/TutorialMark'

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
   * The panel of the violins of a musician in play (partner or on the Master Luthier board), shown next to the card when it
   * grows under the pointer (StacksPanel). A free slot is not declared: the framework shows it as a drop area while a wood
   * that can go there is dragged.
   */
  getLocations(item: MaterialItem<PlayerColor, LocationType, number>, context: ItemContext<PlayerColor, MaterialType, LocationType>) {
    if (item.id === undefined || (item.location.type !== LocationType.PartnerMusicians && item.location.type !== LocationType.MasterMusician)) return []
    const violins = context.rules.material(MaterialType.ViolinToken).location(LocationType.MusicianSlot).parent(context.index)
    if (!violins.length || isMusicianTarget(context)) return []
    const id = isOnRightOfTable(item, context) ? stacksPanelLeftSlot : stacksPanelSlot
    return [{ type: LocationType.MusicianSlot, parent: context.index, id }]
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
      item.location.type === LocationType.PlayerHand && handCardShadow,
      isSelected(item) && selectedCardGlow
    ]
  }

  /** A click on a card opens its help: what it can do now is a button on it (review of Romain, 09/12/2026). */
  menuAlwaysVisible = true

  getItemMenu(item: MaterialItem<PlayerColor, LocationType, number>, context: ItemContext<PlayerColor, MaterialType, LocationType>, legalMoves: MaterialMove[]) {
    if (!legalMoves.length) return undefined
    const { index, rules } = context
    const from = item.location.type
    const cards = rules.material(MaterialType.CharacterCard)
    const actions: CardAction[] = []
    for (const move of legalMoves) {
      const action = getCardAction(move, index, from)
      if (action) actions.push({ action, move })
    }
    // A partner apprentice to use (review of Romain, 10/12/2026: a button on the card, as for the partner musicians, not in
    // the header). With any number of ducats to spend (n°59, n°75), the button asks how many.
    const uses = legalMoves
      .filter(isCustomMoveType(CustomMoveType.UseApprentice))
      .filter((move) => from === LocationType.PartnerApprentices && (move.data as UseApprentice).card === item.id)
    if (uses.length === 1) actions.push({ action: 'activate', move: uses[0] })
    else if (uses.length > 1) actions.push({ action: 'activate', choices: uses })
    // The draw pile: its button is on its top card.
    const draw = legalMoves.find(isCustomMoveType(CustomMoveType.DrawCards))
    if (!actions.length && draw && from === LocationType.Deck && cards.location(LocationType.Deck).maxBy((card) => card.location.x!).getIndex() === index) {
      actions.push({ action: 'draw', move: draw })
    }
    // A card with several places to go (a discard to spread on a pile of Contacts, a card of the hand to swap with a Contact
    // of an opponent): when several cards have to be placed, its button selects it, then a button on each place puts it there.
    const placements = getPlacements(legalMoves)
    if (needsSelection(placements) && placements.some((move) => move.itemIndex === index)) {
      actions.push({ action: 'select', select: index, selected: isSelected(item) })
    }
    // Solo: a card of the line of Stradivarius whose place the card to place can take.
    const swap = getCurrentPlacements(rules, legalMoves).find((move) => isSwappedCard(move, item))
    if (swap) actions.push({ action: 'put-here', move: swap, place: true })
    const slots = this.getSlotButtons(context, legalMoves)
    if (!actions.length && !slots.length) return undefined
    const crowded =
      (from === LocationType.PlayerHand && cards.location(from).player(item.location.player).length > 5) ||
      (from === LocationType.TurnDiscard && areDiscardsCrowded(rules, item.location.player))
    const menu = actions.length > 0 && createElement(CardMenu, { key: 'card', actions, crowded, raised: crowded && item.location.x! % 2 === 1 })
    return createElement(Fragment, null, menu, slots)
  }

  /** Crafting: a button on each free slot of the musician where a wood of the stock can go (MusicianSlotLocator). */
  private getSlotButtons({ index, rules }: ItemContext<PlayerColor, MaterialType, LocationType>, legalMoves: MaterialMove[]) {
    const moves = legalMoves
      .filter(isMoveItemType(MaterialType.ViolinToken))
      .filter((move) => move.location.type === LocationType.MusicianSlot && move.location.parent === index)
    if (!moves.length) return []
    const total = countSlots(rules.material(MaterialType.CharacterCard).getItem<number>(index).id)
    const slots = [...new Set(moves.map((move) => move.location.id as number))]
    return slots.map((slot) =>
      createElement(SlotButton, { key: slot, moves: moves.filter((move) => move.location.id === slot), x: slotX, y: getSlotY(slot, total) })
    )
  }
}

/** Solo: is the card the one of the line of Stradivarius whose place the move takes? */
const isSwappedCard = (move: MaterialMove, { location }: MaterialItem<PlayerColor, LocationType>) =>
  isMoveItemType(MaterialType.CharacterCard)(move) &&
  move.location.type === LocationType.StradivariusContacts &&
  location.type === LocationType.StradivariusContacts &&
  location.player === move.location.player &&
  location.x === move.location.x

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

  menuAlwaysVisible = true

  /** Choose a starting deck with the button of its card. */
  getItemMenu(_item: MaterialItem<PlayerColor, LocationType>, context: ItemContext<PlayerColor, MaterialType, LocationType>, legalMoves: MaterialMove[]) {
    const move = legalMoves.find((move) => isDeleteItemType(MaterialType.StartingCard)(move) && move.itemIndex === context.index)
    return move && createElement(CardMenu, { actions: [{ action: 'choose', move }] })
  }
}

class FrenchStartingCardDescription extends StartingCardDescription {
  images = startingImagesFr
}

/** The first player card lies in landscape, the way its title reads. */
class FirstPlayerCardDescription extends CardDescription<PlayerColor, MaterialType, LocationType> {
  help = FirstPlayerCardHelp
  width = cardHeight
  height = cardWidth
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
   * The button of the help of the board; on the board of the player, the buttons of the turn and the shifts of the whole
   * sheet music (RULES p. 9), under the staff. On its piles of Contacts, the button that puts there the card to place.
   * A player who may change their sheet music but has no study to pay for it finds the help of the Master Luthier in their
   * empty Studies area (review of Romain, 11/12/2026).
   */
  getItemMenu(item: MaterialItem<PlayerColor, LocationType>, context: ItemContext<PlayerColor, MaterialType, LocationType>, legalMoves: MaterialMove[]) {
    const player = item.location.player!
    const name = createElement(BoardCorner, { key: 'corner', help: this.displayHelp(item, context), mine: player === context.player })
    // The piles of Contacts where the card to place can go (the only one, or the one selected with its button).
    const piles = getCurrentPlacements(context.rules, legalMoves)
      .filter((move) => move.location.type === LocationType.Contacts && move.location.player === player)
      .map((move) => createElement(PlaceButton, { key: move.location.id, move, x: contactX(move.location.id), y: contactsY }))
    if (player !== context.player) return createElement(Fragment, null, name, piles)
    const moves = legalMoves.filter(isCustomMoveType<CustomMoveType, NoteMove>(CustomMoveType.MoveNote))
    const left = moves.find((move) => move.data?.type === NoteMoveType.ShiftLeft)
    const right = moves.find((move) => move.data?.type === NoteMoveType.ShiftRight)
    const sequences = createElement(SequenceButtons, { key: 'sequences', moves: legalMoves })
    const rule = context.rules.game.rule?.id
    const study = legalMoves.filter(isCustomMoveType<CustomMoveType, Resource>(CustomMoveType.AskForHelp)).filter((move) => move.data === Resource.Study)
    const noStudy = !context.rules.material(MaterialType.LutherieToken).location(LocationType.Studies).player(player).length
    const help =
      (rule === RuleId.SheetMusic || rule === RuleId.FinalSheetMusic) && noStudy && study.length > 0 &&
      createElement(HelpMenu, { key: 'help', moves: study, x: boardWidth * (studiesPosition.x / 100 - 0.5), y: boardHeight * (studiesPosition.y / 100 - 0.5) })
    return createElement(Fragment, null, name, piles, sequences, (left || right) && createElement(ShiftMenu, { key: 'shift', left, right }), help, ...resourceButtons(legalMoves))
  }
}

/**
 * A Lutherie token that becomes a ducat or a study (the tokens given back, a gain to choose): a button on the right edge of
 * the Ducats area, and of the Studies area, as in the header (Romain, 18/12/2026). The frames of the areas are the ones the
 * tutorial lights (TutorialMark).
 */
const resourceButtons = (legalMoves: MaterialMove[]) =>
  [
    { area: TutorialMark.Ducats, type: LocationType.Ducats, icon: Ducat, label: 'board.action.ducat' },
    { area: TutorialMark.Studies, type: LocationType.Studies, icon: Study, label: 'board.action.study' }
  ].map(({ area, type, icon, label }) => {
    const move = legalMoves.find((move) => isMoveItemType(MaterialType.LutherieToken)(move) && move.location.type === type)
    if (!move) return undefined
    const frame = markArea({ id: area })
    return createElement(MenuButton, {
      key: label,
      move,
      icon,
      label,
      // Astride the right edge of the area, its label always written (Romain, 18/12/2026)
      x: boardWidth * (frame.x / 100 - 0.5) + frame.width / 2,
      y: boardHeight * (frame.y / 100 - 0.5),
      size: resourceButtonSize,
      labelVisible: true
    })
  })

const resourceButtonSize = 1.6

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

/**
 * The tokens are wooden cylinders, seen from above with a slight tilt and drawn with their shadow
 * (app/src/images/README.md).
 */
abstract class WoodenTokenDescription<Id = PlayerColor> extends TokenDescription<PlayerColor, MaterialType, LocationType, Id> {
  width = cylinderImageWidth
  height = cylinderImageHeight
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

  menuAlwaysVisible = true

  /**
   * The moves of a note of the player (up, down, left, right), when the sheet music can change: the note is dragged to the
   * place it goes to, or selected with its button, which shows a button per move (NoteMenu; review of Romain, 11/12/2026).
   * Rameau n°23: a button on a note puts the study on it (Ludo, 23/11/2026: a study could not be put on a note).
   * The last note of the action being played has the button that resolves it.
   */
  getItemMenu(item: MaterialItem<PlayerColor, LocationType>, context: ItemContext<PlayerColor, MaterialType, LocationType>, legalMoves: MaterialMove[]) {
    if (item.location.type !== LocationType.SheetMusic) return undefined
    const beat = item.location.x!
    const noteMoves = item.location.player === context.player ? legalMoves.filter(isCustomMoveType<CustomMoveType, NoteMove>(CustomMoveType.MoveNote)) : []
    const find = (type: NoteMoveType, beat: number) => noteMoves.find((move) => move.data?.type === type && move.data.beat === beat)
    // Moved right, the note is swapped with the next one; moved left, with the one before, the first and last notes being neighbours.
    const moves = {
      up: find(NoteMoveType.Up, beat),
      down: find(NoteMoveType.Down, beat),
      left: find(NoteMoveType.Swap, (beat + BEATS - 1) % BEATS),
      right: find(NoteMoveType.Swap, beat)
    }
    const canMove = !!(moves.up || moves.down || moves.left || moves.right)
    const study = legalMoves.find((move) => isStudyOnNote(move, context.index))
    // The action being played is resolved with a button on the last of its notes; the other ways to resolve it (split, paid
    // with a study) and skipping it stay in the header.
    const task = context.rules.remind<Task[] | undefined>(Memory.Tasks)?.[0]
    const isLastNote = task?.rule === RuleId.PlayAction && item.location.player === task.player && !!task.beats?.length && beat === Math.max(...task.beats)
    const resolve = isLastNote ? legalMoves.find((move) => isCustomMoveType(CustomMoveType.Resolve)(move) && !move.data?.split && !move.data?.payWithStudy) : undefined
    // A note still selected once it cannot move any more keeps its menu, which unselects it.
    if (!canMove && !study && !resolve && !item.selected) return undefined
    const otherSelected = context.rules.material(MaterialType.NoteToken).selected().getIndexes().some((index) => index !== context.index)
    return createElement(NoteMenu, { note: context.index, moves, selected: !!item.selected, otherSelected, study, resolve, time: task?.time })
  }

  /**
   * A note is dragged to the place where one of its moves takes it (SheetMusicLocator). Setup: a note waiting in the turn
   * discard is dragged onto the sheet music.
   */
  canDrag(move: MaterialMove, context: ItemContext<PlayerColor, MaterialType, LocationType>) {
    if (context.rules.material(MaterialType.NoteToken).getItem(context.index).location.player !== context.player) return false
    if (isMoveItemType(MaterialType.NoteToken)(move) && move.itemIndex === context.index) return !!getNotePlacement(move)
    return !!getNoteDestination(context.rules, move, context.index)
  }

  getMoveDropLocations(context: ItemContext<PlayerColor, MaterialType, LocationType>, move: MaterialMove) {
    const destination = getNoteDestination(context.rules, move, context.index)
    return destination ? [destination] : super.getMoveDropLocations(context, move)
  }

  /**
   * The notes of the action being played shine, so that everyone sees where the turn is on the sheet music. Rameau
   * n°23: the notes where a study can be put shine. The note selected to be moved shines.
   */
  highlight(item: MaterialItem<PlayerColor, LocationType>, context: ItemContext<PlayerColor, MaterialType, LocationType>) {
    if (item.selected) return true
    if (isPlayerTurn(context) && context.rules.getLegalMoves(context.player).some((move) => isStudyOnNote(move, context.index))) return true
    if (isFocusAwayFromNotes(context.rules.game, context)) return undefined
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
 * It is in the middle of the top face of the cylinder, which is above the middle of its image by half the side that shows.
 */
const tokenNumberSize = 0.8
const tokenNumber = (value: number) => css`
  &::after {
    content: '${value}';
    position: absolute;
    inset: 0 0 ${tokenPileStep / tokenNumberSize}em 0;
    display: flex;
    align-items: center;
    justify-content: center;
    color: white;
    font-size: ${tokenNumberSize}em;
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

/** Collectors n°33 and n°36 (RecycleHeritage): a violin of the Heritage put back in the reserve. */
const isBackToReserve = (move: MaterialMove, violin: number) =>
  isMoveItemType(MaterialType.ViolinToken)(move) && move.itemIndex === violin && move.location.type === LocationType.Reserve

/** A valorization of a violin of the Heritage: with its button, or dragged onto the level it reaches (HeritageLocator). */
const isValorization = (move: MaterialMove, violin: number) =>
  isMoveItemType(MaterialType.ViolinToken)(move) && move.itemIndex === violin && move.location.type === LocationType.Heritage

/** What the buttons of a violin do: a token put on it (Restoration), the violin put back in the reserve, or the violin valorized. */
const isViolinClick = (move: MaterialMove, violin: number) =>
  isRestoration(move, violin) || isBackToReserve(move, violin) || isValorization(move, violin)

class ViolinTokenDescription extends WoodenTokenDescription {
  help = ViolinTokenHelp
  images = violinImages
  /** Shown on the card in the help of a musician, with their Lutherie tokens. */
  displayInParentItemHelp = true

  menuAlwaysVisible = true

  /**
   * The buttons of a violin: on a musician, a token of the reserve put on it (Restoration, RULES p. 13), on its right; in
   * the Heritage, on its left, the violin put back in the reserve (Collectors n°33 and n°36; Ludo, 23/11/2026: the reserve is no drop area)
   * or valorized, with a button per level it can reach (Geminiani n°70). The violins of a level of the Heritage are all the
   * same: only one of them has the buttons.
   */
  getItemMenu(item: MaterialItem<PlayerColor, LocationType>, context: TokenContext, legalMoves: MaterialMove[]) {
    const { index, rules } = context
    const moves = legalMoves.filter((move) => isViolinClick(move, index))
    if (!moves.length) return undefined
    if (item.location.type === LocationType.Heritage) {
      const pile = rules.material(MaterialType.ViolinToken).location(LocationType.Heritage).player(item.location.player).locationId(item.location.id)
      const active = pile.getIndexes().filter((violin) => legalMoves.some((move) => isViolinClick(move, violin)))
      if (index !== Math.max(...active)) return undefined
    }
    const restore = moves.find((move) => isRestoration(move, index))
    const back = moves.find((move) => isBackToReserve(move, index))
    const levels = moves.filter(isMoveItemType(MaterialType.ViolinToken)).filter((move) => isValorization(move, index))
    // As the button that crafts a violin (SlotButton), on the right of the slot: only the drawing differs.
    if (restore && item.location.type === LocationType.MusicianSlot) {
      return createElement(MenuButton, { move: restore, icon: ActionRestoration, glyph: true, label: 'violin.restore', size: slotButtonSize, x: slotButtonReach, y: 0 })
    }
    // Ageing a wood of the stock: above it, the woods being side by side, 1.5 cm apart.
    if (restore) {
      return createElement(MenuButton, { move: restore, icon: faPlus, label: 'violin.age', size: tokenDiameter, x: 0, y: -tokenDiameter })
    }
    const buttons = [
      back && { key: 'back', move: back, icon: faRotateLeft, label: 'violin.back' },
      ...levels.map((move) => {
        const level: number = move.location.id
        const icon = level > item.location.id ? faAnglesUp : faAnglesDown
        if (levels.length === 1) return { key: level, move, icon, label: 'violin.valorize' }
        return { key: level, move, icon: String(level), text: true, label: 'violin.valorize-level', values: { level } }
      })
    ].filter((button) => !!button)
    return createElement(Fragment, null, buttons.map((button, i) => createElement(MenuButton, { ...button, size: tokenButtonSize, x: -(i + 1) * tokenButtonReach, y: 0 })))
  }

  /**
   * The violins that have a button now shine, but those on the musicians: the button of the Restoration is enough (review
   * of Romain, 10/12/2026).
   */
  highlight(item: MaterialItem<PlayerColor, LocationType>, context: TokenContext) {
    if (item.location.type === LocationType.MusicianSlot) return false
    if (context.player === undefined || !context.rules.isTurnToPlay(context.player)) return undefined
    return context.rules.getLegalMoves(context.player).some((move) => isViolinClick(move, context.index)) || undefined
  }

  /** A wood or a violin without Lutherie token shows its quality, 1; with tokens, the top one shows it. */
  getItemExtraCss(item: MaterialItem<PlayerColor, LocationType>, context: TokenContext) {
    if (item.location.type === LocationType.Reserve) return reserveNumber(item, context)
    const quality = woodQuality(context, context.index)
    return (item.location.type === LocationType.WoodStock || item.location.type === LocationType.MusicianSlot) && quality === 1 ? tokenNumber(quality) : undefined
  }
}

/** The buttons of a token: a small disc next to it. */
const tokenButtonSize = 0.9
const tokenButtonReach = 1.1

/** Inside the card: a filter on the card itself would flatten it, and keep it under its neighbours when it grows under the pointer. */
/**
 * The cards of the hand overlap in a fan: a deeper shadow than the default one sets each apart from the one under it. It
 * goes on the faces, under the hover wrapper of the framework, which is square: they have the rounded corners.
 */
const handCardShadow = css`
  > * > div {
    box-shadow:
      0 0 0.15em black,
      0.15em 0.3em 0.9em rgba(0, 0, 0, 0.9);
  }
`

const selectedCardGlow = css`
  > * {
    filter: drop-shadow(0 0 0.15em #ffd84a) drop-shadow(0 0 0.15em #ffd84a);
  }
`

class LutherieTokenDescription extends WoodenTokenDescription {
  help = LutherieTokenHelp
  images = lutherieImages
  displayInParentItemHelp = true

  menuAlwaysVisible = true

  /**
   * The button of a token puts it back in the reserve, the reserve being no drop area (Ludo, 23/11/2026: lack of tokens,
   * Apprentice n°60, payment of a valorization): on the token on top of a wood or a violin, or on the top token of the pile
   * of the ducats or the studies, which gives one of them. It is on the right of a token on a violin, whose own buttons are
   * on its left, and above the others.
   */
  getItemMenu(item: MaterialItem<PlayerColor, LocationType>, context: TokenContext, legalMoves: MaterialMove[]) {
    const { type, player } = item.location
    if (type === LocationType.Ducats || type === LocationType.Studies) {
      const pile = context.rules.material(MaterialType.LutherieToken).location(type).player(player).getIndexes()
      if (context.index !== Math.max(...pile)) return undefined
    }
    const move = legalMoves.find((move) => isBackToReserveFromPile(move, context))
    if (!move) return undefined
    const position = type === LocationType.OnViolin ? { x: tokenButtonReach, y: 0 } : { x: 0, y: -tokenButtonReach }
    return createElement(MenuButton, { move, icon: faRotateLeft, label: 'token.back', size: tokenButtonSize, ...position })
  }

  /**
   * The tokens that can be put back in the reserve shine, and the top of the violins that have a button, which it hides.
   * Nothing shines for a Restoration, neither the token of the reserve that goes on a violin nor the violins of the
   * musicians: their button is enough (review of Romain, 10/12/2026).
   */
  highlight(item: MaterialItem<PlayerColor, LocationType>, context: TokenContext) {
    if (!isPlayerTurn(context)) return undefined
    const { type, parent, x } = item.location
    const violins = context.rules.material(MaterialType.ViolinToken)
    const onMusician = (violin?: number) => violin !== undefined && violins.getItem(violin).location.type === LocationType.MusicianSlot
    const violin = type === LocationType.OnViolin && x === woodQuality(context, parent!) - 2 && !onMusician(parent) ? parent : undefined
    const moves = context.rules.getLegalMoves(context.player)
    if (moves.some((move) => isBackToReserveFromPile(move, context) || (violin !== undefined && isViolinClick(move, violin)))) return true
    const restores = moves.some(
      (move) => isMoveItemType(MaterialType.LutherieToken)(move) && move.itemIndex === context.index && move.location.type === LocationType.OnViolin && onMusician(move.location.parent)
    )
    return restores ? false : undefined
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
