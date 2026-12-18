/** @jsxImportSource @emotion/react */
import { AccessoriesType, ClotheType, EyebrowType, EyeType, FacialHairType, MouthType, TopType } from '@gamepark/avataaars'
import { Action, getSheetMusicLine } from '@gamepark/paneveggio/material/Action'
import { countSlots, getPrestige, musicians } from '@gamepark/paneveggio/material/CharacterCard'
import { CustomMoveType, Sequence } from '@gamepark/paneveggio/material/CustomMoveType'
import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { MaterialTutorial, TutorialStep } from '@gamepark/react-game'
import { isCustomMoveType, isMoveItemType, isMoveItemTypeAtOnce, Location, Material, MaterialGame, MaterialMove } from '@gamepark/rules-api'
import { GameText } from '../material/GameText'
import { CardMark } from './TutorialMarkLocator'
import { handMovedSteps, panelShiningSteps, TutorialMark } from './TutorialMark'
import { lionel, me, TutorialSetup } from './TutorialSetup'

type Step = TutorialStep<PlayerColor, MaterialType, LocationType, PlayerColor>
type Game = MaterialGame<PlayerColor, MaterialType, LocationType>
type Move = MaterialMove<PlayerColor, MaterialType, LocationType>
type Loc = Location<PlayerColor, LocationType>

/** A text of the tutorial: a gap between its sentences */
const text = (key: string) => () => <GameText id={`tuto.${key}`} gaps />

// ------------------------------------------------------------------ where the popups go

/**
 * A focus zooms on what its step is about; its margin, in em of the table, keeps a part of the screen free for the popup,
 * never over what is highlighted. Popup positions are in em from the centre of the screen, an em being a hundredth of its
 * height: on the narrowest screen the tutorial is made for, 16:10, half its width is 80 em. The player panels stand at the
 * top left of the screen, over the table: a popup on the left stays below them.
 */
const width = { size: { width: 70 } }

/** Something on the left or in the middle of the player area: the popup on the right of the screen */
const ON_LEFT = { margin: { top: 4, bottom: 4, left: 14, right: 40 } }
const RIGHT = { position: { x: 48 }, size: { width: 64 } }
/** Something on the right of the player area (the partners, the violins on them): the popup on the left, under the panels */
const ON_RIGHT = { margin: { top: 4, bottom: 4, left: 36, right: 4 } }
const LEFT = { position: { x: -42, y: 12 }, ...width }
/**
 * The whole player area cannot be zoomed out further than the table: the popup over the Master Luthier board, at the top
 * right, which the text is not about
 */
const ON_AREA = { margin: { top: 2, bottom: 2, left: 2, right: 2 } }
const OVER_MASTER_BOARD = { position: { x: 52, y: -24 }, size: { width: 56 } }
/** Something at the top of the table (the Contacts, the Master Luthier board): the popup below it */
const ON_TOP = { margin: { top: 2, bottom: 24, left: 4, right: 4 } }
const BELOW = { position: { y: 26 }, size: { width: 90 } }
/** Something at the bottom of the table (the hand): the popup above it */
const ON_BOTTOM = { margin: { top: 24, bottom: 2, left: 4, right: 4 } }
/** The hand, zoomed in for its cards to be read (their affiliation icon), the popup at the top of the screen (TOP) */
/**
 * Something on the board of the player, zoomed in, the popup right next to it (Romain, 18/12/2026): a small thing (some
 * tokens, the wood stock) stays at the largest zoom, on the left of the screen, its popup closer to the centre (x)
 */
const ZOOMED = { margin: { top: 3, bottom: 3, left: 3, right: 24 } }
const nextTo = (x = 30, y = 0) => ({ position: { x, y }, size: { width: 50 } })
const ON_HAND = { margin: { top: 9, bottom: 1, left: 4, right: 4 } }
/** Something across the player area (a note and the partners): the popup at the top of the screen */
const ON_MIDDLE = { margin: { top: 26, bottom: 2, left: 4, right: 4 } }
const TOP = { position: { y: -27 }, size: { width: 90 } }
/**
 * On the right edge of the screen, the player area focused ON_LEFT: the whole height of the board stays in sight. 50 em wide
 * at least, for the 2 buttons to stay on one line in every language (Romain, 17/12/2026); on a 16:10 screen, it covers the
 * partners: the steps about them have their popup over the Master Luthier board.
 */
const FAR_RIGHT = { position: { x: 55 }, size: { width: 50 } }
/** A popup with no focus: under the header, which holds the buttons it asks for */
const UNDER_HEADER = { position: { y: -18 }, ...width }
/** Over the sheet music, the partner focused ON_RIGHT: the wood stock below stays in sight (Romain, 18/12/2026) */
const OVER_SHEET_MUSIC = { position: { x: -15, y: -10 }, ...width }
/** The help of the Workshop printed at the bottom of the board, zoomed in as much as possible, the popup wide and above it (Romain, 18/12/2026) */
const ON_WORKSHOP_SUMMARY = { margin: { top: 6, bottom: 1, left: 1, right: 1 } }
const OVER_WORKSHOP_SUMMARY = { position: { y: -20 }, size: { width: 120 } }
/** At the top middle of the screen: the violin on the Noble and the discard area, where the tokens given back wait, stay in sight (Romain, 18/12/2026) */
const TOP_MIDDLE = { position: { y: -30 }, ...width }
/** From the discard area to the Noble, down to the help printed at the bottom of the board, zoomed in under TOP_MIDDLE (Romain, 18/12/2026) */
const ON_HERITAGE = { margin: { top: 7, bottom: 0.5, left: 0.5, right: 0.5 } }
/** The partner focused ON_RIGHT, the popup right next to it, on its left (Romain, 18/12/2026) */
const NEXT_TO_PARTNER = { position: { x: 32, y: 5 }, ...width }
/** Closer to the partners than LEFT, still clear of them: the token Lionel puts on the violin of the Noble (Romain, 17/12/2026) */
const NEAR_NOBLE = { position: { x: 20, y: 12 }, ...width }
/**
 * The apprentice to train, in the hand shifted to the left, and the notes of the sheet music it asks for, zoomed in: the
 * popup above the hand, on the left of those notes (Romain, 18/12/2026)
 */
const ON_APPRENTICE = { margin: { top: 1.2, bottom: 0.5, left: 0.5, right: 2 } }
const OVER_HAND = { position: { x: -15, y: -8 }, size: { width: 50 } }
/** The musicians of the hand, shifted to the left, zoomed in, the popup above them (Romain, 18/12/2026) */
const ON_MUSICIANS = { margin: { top: 2, bottom: 0.5, left: 0.5, right: 0.5 } }
const OVER_MUSICIANS = { position: { x: -40, y: -14 }, size: { width: 60 } }
/** Next to the panel of Lionel, the second one of the column on the left of the screen */
const BESIDE_PANELS = { position: { x: -42, y: -12 }, size: { width: 60 } }
const CENTRE = width
/** The same width for the popups that present the parts of the player area, one after the other (Romain, 17/12/2026) */
const AREA_WIDTH = { size: { width: 60 } }

const isCustom = (type: CustomMoveType, data?: unknown) => (move: Move) =>
  isCustomMoveType(type)(move) && (data === undefined || move.data === data)

/** Lutherie tokens put on a Violin token: the quality of a wood or a violin */
const isOnViolin = (move: Move) =>
  (isMoveItemType(MaterialType.LutherieToken)(move) || isMoveItemTypeAtOnce(MaterialType.LutherieToken)(move)) && move.location.type === LocationType.OnViolin

/** A Lutherie token back in the reserve: the top token of a violin, which wears */
const isWearing = (move: Move) => isMoveItemType(MaterialType.LutherieToken)(move) && move.location.type === LocationType.Reserve

/** A Lutherie token going back to its owner, from a violin put in Heritage */
const isReturningToken = (move: Move) =>
  (isMoveItemType(MaterialType.LutherieToken)(move) || isMoveItemTypeAtOnce(MaterialType.LutherieToken)(move)) && move.location.type === LocationType.ReturnedTokens

/** A Lutherie token put in the Ducats area: a ducat gained */
const isGainingDucat = (move: Move) => isMoveItemType(MaterialType.LutherieToken)(move) && move.location.type === LocationType.Ducats

/** The beats of the sheet music of the player (x from 0 to 6): Wood, Wood, Study, Crafting, Wood, Relation, Restoration */
const beats = (from: number, to = from) => (location: { x?: number }) => location.x! >= from && location.x! <= to

/** A part of the board of the player lit by the tutorial, or an arrow drawn on it (see TutorialMark) */
const mark = (id: TutorialMark, place: Partial<Loc> = {}): Loc => ({ type: LocationType.TutorialMark, player: me, id, ...place })

/**
 * The notes lie on the board: when the board is darkened, they are too, unless the paper under them is lit. Every focus
 * on notes lights their columns (Ludo, 11/12/2026: "la partition est sombre et les notes aussi").
 */
const lightNotes = (steps: Step[]): Step[] =>
  steps.map((step) => {
    const focus = step.focus
    if (!focus) return step
    const lit: Step = {
      ...step,
      focus: (game, context) => {
        const result = focus(game, context)
        const materials = result.materials ?? []
        const notes = materials.filter((material) => material.type === MaterialType.NoteToken).flatMap((material) => material.getItems())
        if (!notes.length) return result
        const columns: Loc[] = []
        for (const player of new Set(notes.map((note) => note.location.player!))) {
          const beats = notes
            .filter((note) => note.location.player === player)
            .map((note) => note.location.x!)
            .sort((a, b) => a - b)
          let last: Loc | undefined
          for (const beat of beats) {
            if (last && last.z === beat - 1) last.z = beat
            else if (!last || last.z !== beat) columns.push((last = mark(TutorialMark.NoteColumns, { player, x: beat, z: beat })))
          }
        }
        return { ...result, locations: [...(result.locations ?? []), ...columns] }
      }
    }
    const move = handMovedSteps.get(step)
    if (move !== undefined) handMovedSteps.set(lit, move)
    const panel = panelShiningSteps.get(step)
    if (panel !== undefined) panelShiningSteps.set(lit, panel)
    return lit
  })

/** A step that lowers the hand of the player (by `drop` cm), for the help printed at the bottom of the board to be seen */
const lowerHand = (step: Step, drop = 6.5): Step => {
  handMovedSteps.set(step, { y: drop })
  return step
}

/**
 * A step that shifts the hand of the player to the left (by `shift` cm): the help printed at the bottom of the board is
 * seen, and the cards of the hand stay readable (Romain, 18/12/2026: the apprentice to train)
 */
const shiftHand = (step: Step, shift = HAND_SHIFT): Step => {
  handMovedSteps.set(step, { x: -shift })
  return step
}
const HAND_SHIFT = 10

/** The examples of the changes of the sheet music, on the 3rd note (Study) and the 4th one (Crafting) of the Wood deck */
const studyBeat = 2
const studyLine = getSheetMusicLine(Action.Study)
const craftingLine = getSheetMusicLine(Action.Crafting)

/**
 * The tutorial: the scenario of script-tuto.txt (written from the scenario of Ludo for BGA, misc/docs/TUTORIAL.md). A first
 * game with the starting decks: the player plays a whole Workshop with the Wood deck, whose sheet music goes through every
 * action, then Lionel a Workshop, told step by step, then the player a Conservation where they train an apprentice, then
 * Lionel a Conservation. The tutorial ends at the start of the 3rd turn of the player; the game goes on against the AI. Each popup tells one thing, and lights what it tells about: a part of the board (TutorialMark), the
 * notes, the cards or the tokens concerned; an arrow shows the examples.
 */
export class Tutorial extends MaterialTutorial<PlayerColor, MaterialType, LocationType, PlayerColor> {
  version = 2
  options = { players: [{ id: me }, { id: lionel }], setup: 1, decks: 1 }
  setup = new TutorialSetup()

  players = [
    { id: me },
    {
      id: lionel,
      name: 'Lionel',
      avatar: {
        topType: TopType.ShortHairShortFlat,
        accessoriesType: AccessoriesType.Prescription02,
        hairColor: 'BrownDark',
        facialHairType: FacialHairType.BeardLight,
        clotheType: ClotheType.BlazerSweater,
        clotheColor: 'Gray02',
        eyeType: EyeType.Happy,
        eyebrowType: EyebrowType.DefaultNatural,
        mouthType: MouthType.Smile,
        skinColor: 'Light'
      }
    }
  ]

  // ------------------------------------------------------------------ what the steps point at

  board(player: PlayerColor) {
    return { [MaterialType.PlayerBoard]: [{ location: { type: LocationType.PlayerBoard, player } }] }
  }

  /** The cards around the board of the player: Contacts, partners, hand. */
  area(game: Game) {
    const around = [LocationType.Contacts, LocationType.PartnerMusicians, LocationType.PartnerApprentices, LocationType.PlayerHand]
    return this.material(game, MaterialType.CharacterCard).location((location) => around.includes(location.type)).player(me)
  }

  notes(game: Game, player = me) {
    return this.material(game, MaterialType.NoteToken).location(LocationType.SheetMusic).player(player)
  }

  cards(game: Game, type: LocationType, player = me) {
    return this.material(game, MaterialType.CharacterCard).location(type).player(player)
  }

  card(game: Game, id: number) {
    return this.material(game, MaterialType.CharacterCard).id(id)
  }

  deck(game: Game) {
    return this.material(game, MaterialType.CharacterCard).location(LocationType.Deck)
  }

  contacts(game: Game, player = me) {
    return this.cards(game, LocationType.Contacts, player)
  }

  tokens(game: Game, type: LocationType, player = me) {
    return this.material(game, MaterialType.LutherieToken).location(type).player(player)
  }

  /** The Violin tokens of a player not used yet, next to their board */
  violinReserve(game: Game, player = me) {
    return this.material(game, MaterialType.ViolinToken).location(LocationType.Reserve).player(player)
  }

  woods(game: Game, player = me) {
    return this.material(game, MaterialType.ViolinToken).location(LocationType.WoodStock).player(player)
  }

  partners(game: Game, player = me) {
    return this.material(game, MaterialType.CharacterCard).location(LocationType.PartnerMusicians).player(player)
  }

  /** The Lutherie tokens on the woods in stock of a player: their quality */
  tokensOnWoods(game: Game, player: PlayerColor) {
    const woods = this.woods(game, player).getIndexes()
    return this.material(game, MaterialType.LutherieToken)
      .location(LocationType.OnViolin)
      .parent((parent) => woods.includes(parent!))
  }

  /** The Lutherie tokens on the violins of a player on musicians: their quality, whoever put them there */
  tokensOnViolins(game: Game, player: PlayerColor) {
    const violins = this.violins(game, player).getIndexes()
    return this.material(game, MaterialType.LutherieToken)
      .location(LocationType.OnViolin)
      .parent((parent) => violins.includes(parent!))
  }

  violins(game: Game, player = me) {
    return this.material(game, MaterialType.ViolinToken).id(player).location(LocationType.MusicianSlot)
  }

  heritage(game: Game, player = me) {
    return this.material(game, MaterialType.ViolinToken).location(LocationType.Heritage).player(player)
  }

  /** The lowest slot of the Noble n°1, the partner of the player: its bonus is a ducat. */
  nobleSlot(game: Game): Loc {
    return { type: LocationType.MusicianSlot, parent: this.card(game, 1).getIndex(), id: 2 }
  }

  /** The 4 musicians of the Master Luthier, with the extra cost of their column under them */
  masterMusicians(game: Game) {
    return this.material(game, MaterialType.CharacterCard).location(LocationType.MasterMusician)
  }

  /** The musicians the player can craft for: their partners and those of the Master Luthier */
  musicians(game: Game) {
    return this.material(game, MaterialType.CharacterCard).location(
      (location) => location.type === LocationType.MasterMusician || (location.type === LocationType.PartnerMusicians && location.player === me)
    )
  }

  /** The Prestige of some musicians, outlined at the top right of their cards */
  prestigeMarks(cards: Material<PlayerColor, MaterialType, LocationType>): Loc[] {
    return cards.getIndexes().map((parent) => ({ type: LocationType.TutorialCardMark, parent, id: CardMark.Prestige }))
  }

  /** The slots of the Noble n°1, from top to bottom */
  nobleSlots(game: Game): Loc[] {
    const parent = this.card(game, 1).getIndex()
    return Array.from({ length: countSlots(1) }, (_, id) => ({ type: LocationType.MusicianSlot, parent, id }))
  }

  /** The wood, the Noble and its lowest slot, where the violin goes */
  craftingOnNoble(game: Game) {
    return { materials: [this.woods(game), this.card(game, 1)], locations: [this.nobleSlot(game)], ...ON_RIGHT }
  }

  masterCosts(): Loc[] {
    return [1, 2, 3, 4].map((id) => ({ type: LocationType.MasterMusician, id }))
  }

  // ------------------------------------------------------------------ what the steps let through

  isCard(id: number, to: LocationType) {
    return (move: Move, game: Game) =>
      isMoveItemType(MaterialType.CharacterCard)(move) && move.location.type === to && this.material(game, MaterialType.CharacterCard).getItem(move.itemIndex).id === id
  }

  /** The violin goes on the lowest slot of the Noble n°1, the partner of the player: its bonus is a ducat. */
  isCraftingOnNoble(move: Move, game: Game) {
    return (
      isMoveItemType(MaterialType.ViolinToken)(move) &&
      move.location.type === LocationType.MusicianSlot &&
      move.location.id === 2 &&
      this.material(game, MaterialType.CharacterCard).getItem(move.location.parent!).id === 1
    )
  }

  /** Lionel restores the violin of the player: a Lutherie token of his on it */
  isRestoringMyViolin(move: Move, game: Game) {
    return (
      isMoveItemType(MaterialType.LutherieToken)(move) &&
      move.location.type === LocationType.OnViolin &&
      this.material(game, MaterialType.ViolinToken).getItem(move.location.parent!).id === me
    )
  }

  /** Lionel crafts on the lowest slot of his Maître de Chapelle n°16: its bonus is a ducat. */
  isCraftingOnChapelMaster(move: Move, game: Game) {
    return (
      isMoveItemType(MaterialType.ViolinToken)(move) &&
      move.location.type === LocationType.MusicianSlot &&
      move.location.id === 2 &&
      this.material(game, MaterialType.CharacterCard).getItem(move.location.parent!).id === 16
    )
  }

  /**
   * A move of Lionel, on his area. His moves are steps of their own, without popup: the framework plays them at once, and
   * a popup could not be closed (only the player can). They keep the focus of the popup that tells them.
   */
  lionelMove(filter: (move: Move, game: Game) => boolean, focus?: Step['focus'], view = lionel): Step {
    return { view, focus, move: { player: lionel, filter } }
  }

  /** An action of the sheet music, its notes focused (and what it changes): the player resolves it with its button */
  resolve(key: string, from: number, to = from, marks: TutorialMark[] = [], place: { position?: { x?: number; y?: number }; size?: { width: number } } = RIGHT): Step {
    return {
      popup: { text: text(key), ...place },
      focus: (game) => ({ materials: [this.notes(game).location(beats(from, to))], locations: marks.map((id) => mark(id)), ...ON_LEFT }),
      move: { filter: isCustom(CustomMoveType.Resolve) }
    }
  }

  /** The spread of the discarded cards and what follows on its own: the wear of the violins, then the aging of the woods */
  endOfWorkshop(game: Game) {
    return {
      materials: [this.card(game, 4), this.contacts(game), this.card(game, 1), this.violins(game), this.woods(game)],
      locations: [mark(TutorialMark.SpreadDiscards), mark(TutorialMark.Wear), mark(TutorialMark.Aging), mark(TutorialMark.WoodStock)],
      ...ON_LEFT
    }
  }

  /** A step on the sheet music: its notes, or some of them, and the marks that show what the popup tells */
  onSheetMusic(key: string, marks: Loc[], notes?: [number, number]): Step {
    return {
      popup: { text: text(key), ...RIGHT },
      focus: (game) => ({
        materials: [notes ? this.notes(game).location(beats(...notes)) : this.notes(game)],
        locations: marks,
        ...ON_LEFT
      })
    }
  }

  /**
   * A popup about what Lionel does, on his area, then his moves, the focus kept. `lowered`: the hand lowered, for the help
   * printed at the bottom of his board.
   */
  lionelSteps(
    key: string,
    focus: Step['focus'],
    popup: Partial<Omit<NonNullable<Step['popup']>, 'text'>>,
    moves: ((move: Move, game: Game) => boolean)[],
    lowered = false,
    view = lionel
  ): Step[] {
    const steps: Step[] = [{ view, popup: { text: text(key), ...popup }, focus }, ...moves.map((filter) => this.lionelMove(filter, focus, view))]
    return lowered ? steps.map((step) => lowerHand(step)) : steps
  }

  /** A step during which the panel of a player shines: there, a click displays their area */
  shinePanel(step: Step, player: PlayerColor): Step {
    panelShiningSteps.set(step, player)
    return step
  }

  /** The Maître de Chapelle of Lionel and his violin on it */
  lionelViolin(game: Game) {
    return { materials: [this.card(game, 16), this.violins(game, lionel)], ...ON_RIGHT }
  }

  // ------------------------------------------------------------------ the scenario

  steps: Step[] = lightNotes([
    { popup: { text: text('welcome'), ...CENTRE } },
    { popup: { text: text('theme'), ...CENTRE } },

    // ---------------------------------------------------------------- the player area, one part after the other
    {
      popup: { text: text('board'), ...OVER_MASTER_BOARD },
      focus: (game) => ({ staticItems: this.board(me), materials: [this.area(game)], ...ON_AREA })
    },
    {
      popup: { text: text('board-contacts'), position: { y: 13 }, ...AREA_WIDTH },
      focus: (game) => ({ materials: [this.contacts(game)], margin: { top: 2, bottom: 14, left: 4, right: 4 } })
    },
    {
      popup: { text: text('board-partners'), position: { x: 19, y: 4 }, ...AREA_WIDTH },
      focus: (game) => ({ materials: [this.cards(game, LocationType.PartnerMusicians), this.cards(game, LocationType.PartnerApprentices)], ...ON_RIGHT })
    },
    {
      popup: { text: text('board-hand'), position: { y: 4 }, ...AREA_WIDTH },
      focus: (game) => ({ materials: [this.cards(game, LocationType.PlayerHand)], ...ON_BOTTOM })
    },

    lowerHand({
      popup: { text: text('sequence'), ...UNDER_HEADER },
      focus: () => ({ locations: [mark(TutorialMark.WorkshopSummary), mark(TutorialMark.ConservationSummary)], ...ON_BOTTOM }),
      move: { filter: isCustom(CustomMoveType.ChooseSequence, Sequence.Workshop) }
    }),

    // ---------------------------------------------------------------- Workshop: the sheet music it plays, then Wood, boosted by a card
    // Each concept is told when the next action shows it (Romain, 17/12/2026): the sheet music once the Workshop is chosen, the
    // Ducats and the wood stock with the Wood action, the Lutherie tokens and the reserve with its resolution, the Studies with
    // the Study action
    this.onSheetMusic('sheet-music', [mark(TutorialMark.SheetMusic), mark(TutorialMark.Beats)]),
    this.onSheetMusic('action-lines', [mark(TutorialMark.SheetMusic), mark(TutorialMark.ActionLines)]),
    this.onSheetMusic('wood', [], [0, 1]),
    // The action is boosted before its effect is told (Romain, 18/12/2026): the effect then speaks of the quality it gives.
    // First the affiliation of the cards, the icon at the top left of the 3 cards of the hand, 2 of them Wood
    {
      popup: { text: text('affiliation'), ...TOP },
      focus: (game) => {
        const hand = this.cards(game, LocationType.PlayerHand)
        return { materials: [hand], locations: hand.getIndexes().map((parent) => ({ type: LocationType.TutorialCardMark, parent, id: CardMark.Affiliation })), ...ON_HAND }
      }
    },
    {
      popup: { text: text('boost'), ...RIGHT },
      focus: (game) => ({ materials: [this.card(game, 4), this.notes(game).location(beats(0, 1))], ...ON_LEFT }),
      move: { filter: this.isCard(4, LocationType.TurnDiscard) }
    },
    // The Wood action told one thing at a time (Romain, 18/12/2026): what it is for, the 2 kinds of tokens, the ducat that is
    // a Lutherie token, the purchase; the resolution stops before the Lutherie tokens go on the wood, told by their own popup
    {
      popup: { text: text('wood-effect'), ...nextTo() },
      focus: (game) => ({ materials: [this.notes(game).location(beats(0, 1))], locations: [mark(TutorialMark.WoodStock)], ...ZOOMED })
    },
    {
      popup: { text: text('tokens'), ...nextTo(-8) },
      focus: (game) => ({ materials: [this.violinReserve(game), this.tokens(game, LocationType.Reserve)], ...ZOOMED })
    },
    {
      popup: { text: text('ducats'), ...nextTo() },
      focus: (game) => ({ materials: [this.tokens(game, LocationType.Ducats)], locations: [mark(TutorialMark.Ducats)], ...ZOOMED })
    },
    {
      // Above the Resolve button on the notes and its label
      popup: { text: text('resolve-wood'), ...nextTo(36, -18) },
      focus: (game) => ({
        materials: [this.notes(game).location(beats(0, 1)), this.tokens(game, LocationType.Ducats), this.violinReserve(game)],
        locations: [mark(TutorialMark.Ducats), mark(TutorialMark.WoodStock)],
        ...ZOOMED
      }),
      move: { filter: isCustom(CustomMoveType.Resolve), interrupt: (move) => isOnViolin(move) }
    },
    // The Lutherie tokens wait on the reserve while the popup is open: closing it puts them on the wood (a step with a move,
    // for the framework to play the interrupted moves when its popup is closed)
    {
      popup: { text: text('wood-stock'), ...nextTo(16) },
      focus: (game) => ({ materials: [this.woods(game)], locations: [mark(TutorialMark.WoodStock)], ...ZOOMED }),
      move: {}
    },
    {
      popup: { text: text('wood-quality'), ...nextTo(16) },
      focus: (game) => ({ materials: [this.woods(game), this.tokensOnWoods(game, me)], locations: [mark(TutorialMark.WoodStock)], ...ZOOMED })
    },
    {
      popup: { text: text('wood-durability'), ...nextTo(16) },
      focus: (game) => ({ materials: [this.woods(game)], locations: [mark(TutorialMark.WoodStock)], ...ZOOMED })
    },

    // ---------------------------------------------------------------- Study, Crafting
    {
      popup: { text: text('study'), ...RIGHT },
      focus: (game) => ({ materials: [this.notes(game).location(beats(2)), this.tokens(game, LocationType.Reserve)], locations: [mark(TutorialMark.Studies)], ...ON_LEFT }),
      move: { filter: isCustom(CustomMoveType.Resolve) }
    },
    // Crafting told one thing at a time (Romain, 18/12/2026): what it does, the Prestige of the musicians, the time it needs,
    // the musicians of the Master Luthier and the partners, their slots; the action is then resolved on its own, and the player
    // only crafts the violin
    {
      popup: { text: text('crafting'), ...RIGHT },
      focus: (game) => ({ materials: [this.notes(game).location(beats(3))], ...ON_LEFT })
    },
    {
      // Zoomed in on the 5 cards, the popup right next to them (Romain, 18/12/2026)
      popup: { text: text('crafting-prestige'), position: { x: -2, y: 3.5 }, ...width },
      focus: (game) => ({ materials: [this.musicians(game)], locations: this.prestigeMarks(this.musicians(game)), margin: { top: 0.5, bottom: 0.5, left: 20, right: 1 } })
    },
    {
      // Below: the note on the board, the Noble on its right and the Master Luthier board above them stay in sight
      popup: { text: text('crafting-time'), ...BELOW },
      focus: (game) => {
        const musicians = this.musicians(game).id((id) => getPrestige(id as number) === 1)
        return { materials: [this.notes(game).location(beats(3)), musicians], locations: this.prestigeMarks(musicians), ...ON_TOP }
      }
    },
    {
      popup: { text: text('master-luthier'), ...BELOW },
      focus: (game) => ({ materials: [this.masterMusicians(game)], locations: this.masterCosts(), ...ON_TOP })
    },
    {
      popup: { text: text('crafting-partners'), ...NEXT_TO_PARTNER },
      focus: (game) => ({ materials: [this.partners(game)], ...ON_RIGHT })
    },
    {
      popup: { text: text('crafting-slots'), ...NEXT_TO_PARTNER },
      focus: (game) => ({ materials: [this.card(game, 1)], locations: this.nobleSlots(game), ...ON_RIGHT })
    },
    { focus: (game) => this.craftingOnNoble(game), move: { filter: isCustom(CustomMoveType.Resolve), auto: true } },
    {
      popup: { text: text('crafting-slot'), ...OVER_SHEET_MUSIC },
      focus: (game) => this.craftingOnNoble(game),
      // The bonus of the slot waits for the next popup, which tells it (Romain, 18/12/2026)
      move: { filter: (move, game) => this.isCraftingOnNoble(move, game), interrupt: (move) => isGainingDucat(move) }
    },
    // Closing the popup gains the ducat (a step with a move, for the framework to play the interrupted moves)
    {
      popup: { text: text('violin'), ...OVER_SHEET_MUSIC },
      focus: (game) => ({
        materials: [this.card(game, 1), this.violins(game), this.tokens(game, LocationType.Ducats)],
        locations: [mark(TutorialMark.Ducats)],
        ...ON_RIGHT
      }),
      move: {}
    },

    // ---------------------------------------------------------------- Wood again, Relation, Restoration
    // Higher than RIGHT, the Resolve button on the note and its label in sight (Romain, 18/12/2026)
    this.resolve('wood-again', 4, 4, [TutorialMark.Ducats, TutorialMark.WoodStock], { position: { x: 48, y: -24 }, size: RIGHT.size }),
    {
      // The popup at the top: the partner musician whose Relation effect can be used stays in sight, lit (Ludo, 11/12/2026)
      popup: { text: text('relation'), ...TOP },
      focus: (game) => ({ materials: [this.notes(game).location(beats(5)), this.card(game, 1), this.violins(game)], ...ON_MIDDLE }),
      move: { filter: isCustom(CustomMoveType.Resolve) }
    },
    {
      // The Noble and its violin, whose Relation effect needs a ducat, and the empty Ducats area (Romain, 18/12/2026)
      // 3 em higher than UNDER_HEADER: the title of the Noble stays in sight (Romain, 18/12/2026)
      popup: { text: text('draw'), ...UNDER_HEADER, position: { y: UNDER_HEADER.position.y - 3 } },
      focus: (game) => ({ materials: [this.card(game, 1), this.violins(game)], locations: [mark(TutorialMark.Ducats)], ...ON_MIDDLE }),
      move: { filter: isCustom(CustomMoveType.DrawCards) }
    },
    {
      // 25 em to the right of BELOW and 5 em higher (Romain, 18/12/2026)
      popup: { text: text('contacts'), ...BELOW, position: { x: 25, y: BELOW.position.y - 5 } },
      // The deck, on the left of the Contacts, lit with them: the popup tells about both
      focus: (game) => ({ materials: [this.deck(game), this.contacts(game)], ...ON_TOP }),
      move: { filter: this.isCard(9, LocationType.PlayerHand) }
    },
    {
      popup: { text: text('restoration'), ...TOP },
      focus: (game) => ({ materials: [this.notes(game).location(beats(6)), this.card(game, 1), this.violins(game)], ...ON_MIDDLE }),
      move: { filter: isCustom(CustomMoveType.Resolve) }
    },
    // Restoration told one thing at a time (Romain, 18/12/2026): the violins it can restore, what restoring an opponent's
    // violin gives, then the player restores theirs
    {
      popup: { text: text('restoration-any'), ...NEXT_TO_PARTNER },
      focus: (game) => ({ materials: [this.card(game, 1), this.violins(game), this.tokensOnViolins(game, me)], ...ON_RIGHT })
    },
    {
      popup: { text: text('restoration-opponent'), ...NEXT_TO_PARTNER },
      focus: (game) => ({ materials: [this.card(game, 1), this.violins(game), this.tokensOnViolins(game, me)], ...ON_RIGHT })
    },
    {
      popup: { text: text('restore'), ...NEXT_TO_PARTNER },
      focus: (game) => ({ materials: [this.card(game, 1), this.violins(game)], ...ON_RIGHT }),
      move: { filter: (move) => isMoveItemType(MaterialType.LutherieToken)(move) && move.location.type === LocationType.OnViolin }
    },

    // ---------------------------------------------------------------- end of the Workshop
    // The player validates before the Contacts are refilled, then once the discarded cards are spread: the turn then ends
    // on its own.
    // Every operation that follows the sheet music is shown on the help printed at the bottom of the board, the hand of the
    // player lowered, so that the players follow the whole Workshop on their board (Ludo, 11/12/2026).
    lowerHand({
      popup: { text: text('workshop-end'), ...OVER_WORKSHOP_SUMMARY },
      focus: () => ({ locations: [mark(TutorialMark.WorkshopSummary)], ...ON_WORKSHOP_SUMMARY })
    }),
    lowerHand({
      // The 2 musicians of the Master Luthier with an end of turn effect (Romain, 18/12/2026)
      // Zoomed in on them, the popup on their left (Romain, 18/12/2026)
      popup: { text: text('end-of-turn-effect'), position: { x: -6, y: -19 }, ...width },
      focus: (game) => ({
        materials: [this.masterMusicians(game).id((id) => musicians[id as number]?.relation === undefined)],
        margin: { top: 2, bottom: 2, left: 2, right: 2 }
      })
    }),
    // The end of the Workshop is validated on its own, without a popup (Romain, 18/12/2026); the refill of the Contacts waits
    // for the popup that tells it, and is played when it is closed (a step with a move)
    lowerHand({
      focus: (game) => ({ materials: [this.contacts(game)], locations: [mark(TutorialMark.ContactsRefill)], ...ON_LEFT }),
      move: { filter: isCustom(CustomMoveType.Pass), auto: true, interrupt: (move) => isMoveItemType(MaterialType.CharacterCard)(move) && move.location.type === LocationType.Contacts }
    }),
    lowerHand({
      popup: { text: text('contacts-refill'), ...FAR_RIGHT },
      focus: (game) => ({ materials: [this.deck(game), this.contacts(game)], locations: [mark(TutorialMark.ContactsRefill)], ...ON_LEFT }),
      move: {}
    }),
    lowerHand({
      popup: { text: text('spread'), ...OVER_MASTER_BOARD },
      focus: (game) => this.endOfWorkshop(game),
      move: { filter: this.isCard(4, LocationType.Contacts) }
    }),
    // Once the card is placed, the violins wear then the woods age on their own (Ludo, 11/12/2026: "le bois a vieilli avant
    // que les violons s'usent"). Each one waits for the popup that tells it, and is played when it is closed (Romain, 18/12/2026)
    { focus: (game) => this.endOfWorkshop(game), move: { filter: isCustom(CustomMoveType.Pass), auto: true, interrupt: isWearing } },
    lowerHand({
      popup: { text: text('wear'), ...OVER_MASTER_BOARD },
      focus: (game) => ({ materials: [this.card(game, 1), this.violins(game), this.tokensOnViolins(game, me)], locations: [mark(TutorialMark.Wear)], ...ON_LEFT }),
      move: { interrupt: isOnViolin }
    }),
    lowerHand({
      popup: { text: text('aging'), ...FAR_RIGHT },
      focus: (game) => ({ materials: [this.woods(game), this.tokensOnWoods(game, me)], locations: [mark(TutorialMark.WoodStock), mark(TutorialMark.Aging)], ...ON_LEFT }),
      move: {}
    }),

    // ---------------------------------------------------------------- Lionel: a Workshop, seen on his own area
    // First on the area of the player: where to click to display the area of Lionel, his panel shining (Romain, 17/12/2026)
    this.shinePanel({ popup: { text: text('opponent-turn'), ...BESIDE_PANELS } }, lionel),
    // His moves are the ones the bot plays in this position (PaneveggioAI, measured on 17/12/2026), the Workshop imposed.
    ...this.lionelSteps(
      'opponent',
      () => ({ locations: [mark(TutorialMark.WorkshopSummary, { player: lionel })], ...ON_BOTTOM }),
      UNDER_HEADER, [isCustom(CustomMoveType.ChooseSequence, Sequence.Workshop)], true),
    ...this.lionelSteps('opponent-skip', (game) => ({ materials: [this.notes(game, lionel).location(beats(0))], ...ON_LEFT }), RIGHT, [isCustom(CustomMoveType.Pass)]),
    // The cards of his hand are hidden: the card is told once discarded, face up
    this.lionelMove(this.isCard(3, LocationType.TurnDiscard), (game) => ({ materials: [this.notes(game, lionel).location(beats(1)), this.cards(game, LocationType.PlayerHand, lionel)], ...ON_LEFT })),
    ...this.lionelSteps(
      'opponent-boost',
      (game) => ({ materials: [this.notes(game, lionel).location(beats(1)), this.card(game, 3)], ...ON_LEFT }),
      RIGHT,
      []
    ),
    ...this.lionelSteps(
      'opponent-wood',
      (game) => ({
        materials: [this.notes(game, lionel).location(beats(1)), this.tokens(game, LocationType.Ducats, lionel), this.woods(game, lionel)],
        locations: [mark(TutorialMark.Ducats, { player: lionel }), mark(TutorialMark.WoodStock, { player: lionel })],
        ...ON_LEFT
      }),
      RIGHT,
      [isCustom(CustomMoveType.Resolve)]
    ),
    ...this.lionelSteps(
      'opponent-study',
      (game) => ({ materials: [this.notes(game, lionel).location(beats(2, 3))], locations: [mark(TutorialMark.Studies, { player: lionel })], ...ON_LEFT }),
      RIGHT,
      [isCustom(CustomMoveType.Resolve)]
    ),
    ...this.lionelSteps(
      'opponent-crafting',
      (game) => ({
        materials: [this.notes(game, lionel).location(beats(4)), this.woods(game, lionel), this.tokensOnWoods(game, lionel), this.card(game, 16), this.violins(game, lionel)],
        ...ON_MIDDLE
      }),
      TOP,
      [isCustom(CustomMoveType.Resolve), (move, game) => this.isCraftingOnChapelMaster(move, game)]
    ),
    ...this.lionelSteps(
      'opponent-relation',
      (game) => ({ materials: [this.notes(game, lionel).location(beats(5)), this.contacts(game, lionel)], ...ON_TOP }),
      BELOW,
      [isCustom(CustomMoveType.Resolve), isCustom(CustomMoveType.DrawCards), this.isCard(25, LocationType.PlayerHand)]
    ),
    // The Restoration in 3 steps (Romain, 17/12/2026): what Lionel is about to do, on his area; then the token he puts on
    // the violin of the player, on their area; then what that token gives him
    ...this.lionelSteps(
      'opponent-restoration',
      (game) => ({ materials: [this.notes(game, lionel).location(beats(6))], ...ON_LEFT }),
      RIGHT,
      [isCustom(CustomMoveType.Resolve)]
    ),
    ...this.lionelSteps(
      'opponent-restore',
      (game) => ({ materials: [this.card(game, 1), this.violins(game), this.tokensOnViolins(game, me)], ...ON_RIGHT }),
      NEAR_NOBLE,
      [(move, game) => this.isRestoringMyViolin(move, game)],
      false,
      me
    ),
    {
      view: me,
      popup: { text: text('opponent-token'), ...NEAR_NOBLE },
      focus: (game) => ({ materials: [this.card(game, 1), this.violins(game), this.tokensOnViolins(game, me)], ...ON_RIGHT })
    },
    // The end of turn effect is passed, then the empty pile of Contacts refilled on its own; the card goes on that pile
    ...this.lionelSteps(
      'opponent-end',
      (game) => ({
        materials: [this.contacts(game, lionel), this.cards(game, LocationType.TurnDiscard, lionel)],
        locations: [mark(TutorialMark.ContactsRefill, { player: lionel }), mark(TutorialMark.SpreadDiscards, { player: lionel })],
        // Zoomed as much as possible, the cards just in sight; the popup over the board (Romain, 17/12/2026). Margins in em of the table: they grow with the zoom
        margin: { top: 0, bottom: 1, left: 1, right: 6 }
      }),
      { position: { x: 62, y: 10 }, size: { width: 60 } },
      [isCustom(CustomMoveType.Pass), (move, game) => this.isCard(3, LocationType.Contacts)(move, game) && isMoveItemType(MaterialType.CharacterCard)(move) && move.location.id === 1],
      true
    ),
    // His violin wears once the popup is closed (Romain, 17/12/2026): he validates, in sight of the violin
    { view: lionel, popup: { text: text('opponent-wear'), position: { x: 36, y: 5 }, size: { width: 50 } }, focus: (game) => this.lionelViolin(game) },
    this.lionelMove(isCustom(CustomMoveType.Pass), (game) => this.lionelViolin(game)),

    // ---------------------------------------------------------------- the player: a Conservation
    lowerHand({
      popup: { text: text('conservation'), ...UNDER_HEADER },
      focus: () => ({ locations: [mark(TutorialMark.ConservationSummary)], ...ON_BOTTOM }),
      // The violin goes to Heritage once chosen: its tokens go back first, then the violin. Each one waits for the popup that
      // tells what is going to happen, and is played when it is closed (Romain, 18/12/2026)
      move: { filter: isCustom(CustomMoveType.ChooseSequence, Sequence.Conservation), interrupt: isReturningToken }
    }),
    // Each operation of the Conservation lights its box of the help printed at the bottom of the board, the hand lowered
    // (Ludo, 11/12/2026: "pour la phase conservation il faut que les joueurs voient le plateau joueur").
    lowerHand({
      popup: { text: text('heritage-tokens'), ...TOP_MIDDLE },
      focus: (game) => ({
        materials: [this.card(game, 1), this.violins(game), this.tokensOnViolins(game, me)],
        locations: [{ type: LocationType.TurnDiscard, player: me }, mark(TutorialMark.HeritageSummary)],
        ...ON_HERITAGE
      }),
      move: { interrupt: (move) => isMoveItemType(MaterialType.ViolinToken)(move) && move.location.type === LocationType.Heritage }
    }),
    lowerHand({
      popup: { text: text('heritage'), ...TOP_MIDDLE },
      focus: (game) => ({
        materials: [this.card(game, 1), this.violins(game), this.tokens(game, LocationType.ReturnedTokens)],
        locations: [{ type: LocationType.TurnDiscard, player: me }, mark(TutorialMark.Heritage), mark(TutorialMark.HeritageSummary)],
        ...ON_HERITAGE
      }),
      move: {}
    }),
    lowerHand({
      // Zoomed in, the popup above the Ducats and Studies areas (Romain, 18/12/2026)
      popup: { text: text('returned-tokens'), position: { x: 21, y: -26 }, size: { width: 110 } },
      focus: (game) => ({
        materials: [this.tokens(game, LocationType.ReturnedTokens), this.tokens(game, LocationType.Ducats), this.tokens(game, LocationType.Studies)],
        locations: [mark(TutorialMark.Ducats), mark(TutorialMark.Studies), mark(TutorialMark.HeritageSummary)],
        margin: { top: 1, bottom: 0.5, left: 0.5, right: 0.5 }
      }),
      move: { filter: (move) => isMoveItemType(MaterialType.LutherieToken)(move) && move.location.type === LocationType.Ducats }
    }),
    lowerHand({ move: { filter: (move) => isMoveItemType(MaterialType.LutherieToken)(move) && move.location.type === LocationType.Studies } }),
    // The apprentice told one thing at a time (Romain, 18/12/2026): where it comes from, its conditions, the sheet music that
    // meets them, then what it brings. The hand is shifted to the left, its cards readable, from there to the end of the turn
    shiftHand({
      popup: { text: text('apprentice'), ...OVER_HAND },
      focus: (game) => ({ materials: [this.cards(game, LocationType.PlayerHand)], locations: [mark(TutorialMark.ApprenticesSummary)], ...ON_APPRENTICE })
    }),
    shiftHand({
      popup: { text: text('apprentice-conditions'), ...OVER_HAND },
      // Only the conditions of the apprentice, not the whole card (Romain, 18/12/2026)
      focus: (game) => ({ locations: [{ type: LocationType.TutorialCardMark, parent: this.card(game, 15).getIndex(), id: CardMark.Conditions }], ...ON_APPRENTICE })
    }),
    shiftHand({
      // 10 em further left than OVER_HAND (Romain, 18/12/2026)
      popup: { text: text('apprentice-train'), ...OVER_HAND, position: { x: OVER_HAND.position.x - 10, y: OVER_HAND.position.y } },
      focus: (game) => ({ materials: [this.card(game, 15), this.notes(game).location(beats(3, 5))], ...ON_APPRENTICE }),
      move: { filter: this.isCard(15, LocationType.PartnerApprentices) }
    }),
    shiftHand({
      popup: { text: text('apprentice-effect'), ...NEXT_TO_PARTNER },
      focus: (game) => ({ materials: [this.card(game, 15)], ...ON_RIGHT })
    }),
    // The musicians of the hand, zoomed in, the popup above them (Romain, 18/12/2026): then their prerequisites
    shiftHand({
      popup: { text: text('musicians'), ...OVER_MUSICIANS },
      focus: (game) => ({ materials: [this.cards(game, LocationType.PlayerHand)], ...ON_MUSICIANS })
    }),
    shiftHand({
      // A longer text: higher and wider, the prerequisites in sight
      popup: { text: text('musicians-prerequisites'), position: { x: -38, y: -22 }, size: { width: 72 } },
      focus: (game) => ({
        locations: this.cards(game, LocationType.PlayerHand)
          .getIndexes()
          .map((parent) => ({ type: LocationType.TutorialCardMark, parent, id: CardMark.Prerequisites })),
        ...ON_MUSICIANS
      })
    }),
    shiftHand({
      // 16 em lower than UNDER_HEADER (Romain, 18/12/2026)
      popup: { text: text('musicians-end'), ...UNDER_HEADER, position: { y: UNDER_HEADER.position.y + 16 } },
      focus: () => ({ locations: [mark(TutorialMark.ConservationSummary)], ...ON_BOTTOM }),
      move: { filter: isCustom(CustomMoveType.Pass) }
    }),

    // ---------------------------------------------------------------- Lionel: a Conservation (imposed: the bot would play a Workshop)
    ...this.lionelSteps(
      'opponent-returned',
      (game) => ({
        materials: [this.tokens(game, LocationType.ReturnedTokens, lionel), this.tokens(game, LocationType.Ducats, lionel)],
        locations: [mark(TutorialMark.Ducats, { player: lionel })],
        ...ON_LEFT
      }),
      RIGHT,
      [(move) => isMoveItemType(MaterialType.LutherieToken)(move) && move.location.type === LocationType.Ducats]
    ),
    ...this.lionelSteps(
      'opponent-conservation',
      (game) => ({
        materials: [this.card(game, 16), this.violins(game, lionel), this.heritage(game, lionel)],
        locations: [mark(TutorialMark.ConservationSummary, { player: lionel }), mark(TutorialMark.Heritage, { player: lionel })],
        ...ON_LEFT
      }),
      // Over the Master Luthier board: a popup on the right would hide the Maître de Chapelle and the violin it talks about
      OVER_MASTER_BOARD,
      [isCustom(CustomMoveType.ChooseSequence, Sequence.Conservation)],
      true
    ),
    ...this.lionelSteps(
      'opponent-keep',
      (game) => ({
        materials: [this.heritage(game, lionel), this.cards(game, LocationType.PlayerHand, lionel)],
        locations: [mark(TutorialMark.Heritage, { player: lionel })],
        ...ON_LEFT
      }),
      FAR_RIGHT,
      [isCustom(CustomMoveType.Pass)]
    ),

    // ---------------------------------------------------------------- the turn 3 of the player: changing the sheet music, one example for each change
    // At the end, with a study to spend and the actions known (Romain, 17/12/2026)
    this.onSheetMusic('change-sheet-music', [mark(TutorialMark.SheetMusic), mark(TutorialMark.Studies)]),
    this.onSheetMusic('change-move', [mark(TutorialMark.NoteUpDown, { x: studyBeat, y: studyLine })], [studyBeat, studyBeat]),
    this.onSheetMusic('change-swap', [mark(TutorialMark.NoteSwap, { x: studyBeat, y: studyLine, z: craftingLine })], [studyBeat, studyBeat + 1]),
    this.onSheetMusic('change-shift', [mark(TutorialMark.SheetMusic), mark(TutorialMark.NotesShift)]),
    // The help of the Master Luthier, for a ducat or a study missing, after the studies are spent on the sheet music (Romain, 18/12/2026)
    {
      // 20 em to the left of BELOW and 20 em higher (Romain, 18/12/2026)
      popup: { text: text('help-area'), ...BELOW, position: { x: -20, y: BELOW.position.y - 20 } },
      focus: () => ({ locations: [{ type: LocationType.TutorialMasterMark }], ...ON_TOP })
    },

    // ---------------------------------------------------------------- the end of the game
    { popup: { text: text('end-of-game'), ...CENTRE } },
    {
      popup: { text: text('score'), ...LEFT },
      focus: (game) => ({
        materials: [this.heritage(game), this.cards(game, LocationType.PartnerMusicians), this.cards(game, LocationType.PartnerApprentices)],
        locations: [mark(TutorialMark.Heritage)],
        ...ON_RIGHT
      })
    },
    { popup: { text: text('good-luck'), ...CENTRE } }
  ])
}
