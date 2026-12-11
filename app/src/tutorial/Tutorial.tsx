/** @jsxImportSource @emotion/react */
import { AccessoriesType, ClotheType, EyebrowType, EyeType, FacialHairType, MouthType, TopType } from '@gamepark/avataaars'
import { Action, getSheetMusicLine } from '@gamepark/paneveggio/material/Action'
import { CustomMoveType, Sequence } from '@gamepark/paneveggio/material/CustomMoveType'
import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { MaterialTutorial, TutorialStep } from '@gamepark/react-game'
import { isCustomMoveType, isMoveItemType, Location, MaterialGame, MaterialMove } from '@gamepark/rules-api'
import { GameText } from '../material/GameText'
import { handLoweredSteps, TutorialMark } from './TutorialMark'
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
const ABOVE = { position: { y: 4 }, size: { width: 90 } }
/** Something across the player area (a note and the partners): the popup at the top of the screen */
const ON_MIDDLE = { margin: { top: 26, bottom: 2, left: 4, right: 4 } }
const TOP = { position: { y: -27 }, size: { width: 90 } }
/** Narrow, on the right of the player area focused ON_LEFT: the whole height of the board stays in sight */
const FAR_RIGHT = { position: { x: 60 }, size: { width: 40 } }
/** A popup with no focus: under the header, which holds the buttons it asks for */
const UNDER_HEADER = { position: { y: -18 }, ...width }
const CENTRE = width

const isCustom = (type: CustomMoveType, data?: unknown) => (move: Move) =>
  isCustomMoveType(type)(move) && (data === undefined || move.data === data)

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
        const beats = materials
          .filter((material) => material.type === MaterialType.NoteToken)
          .flatMap((material) => material.getItems().map((item) => item.location.x!))
          .sort((a, b) => a - b)
        if (!beats.length) return result
        const columns: Loc[] = []
        for (const beat of beats) {
          const last = columns[columns.length - 1]
          if (last && last.z === beat - 1) last.z = beat
          else if (!last || last.z !== beat) columns.push(mark(TutorialMark.NoteColumns, { x: beat, z: beat }))
        }
        return { ...result, locations: [...(result.locations ?? []), ...columns] }
      }
    }
    const drop = handLoweredSteps.get(step)
    if (drop !== undefined) handLoweredSteps.set(lit, drop)
    return lit
  })

/** A step that lowers the hand of the player (by `drop` cm), for the help printed at the bottom of the board to be seen */
const lowerHand = (step: Step, drop = 6.5): Step => {
  handLoweredSteps.set(step, drop)
  return step
}

/** The examples of the changes of the sheet music, on the 3rd note (Study) and the 4th one (Crafting) of the Wood deck */
const studyBeat = 2
const studyLine = getSheetMusicLine(Action.Study)
const craftingLine = getSheetMusicLine(Action.Crafting)

/**
 * The tutorial: the scenario of script-tuto.txt (written from the scenario of Ludo for BGA, misc/docs/TUTORIAL.md). A first
 * game with the starting decks: the player plays a whole Workshop with the Wood deck, whose sheet music goes through every
 * action, then Lionel a Conservation, then the player a Conservation where they train an apprentice. Then the game goes on
 * against the AI. Each popup tells one thing, and lights what it tells about: a part of the board (TutorialMark), the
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

  notes(game: Game) {
    return this.material(game, MaterialType.NoteToken).location(LocationType.SheetMusic).player(me)
  }

  cards(game: Game, type: LocationType) {
    return this.material(game, MaterialType.CharacterCard).location(type).player(me)
  }

  card(game: Game, id: number) {
    return this.material(game, MaterialType.CharacterCard).id(id)
  }

  contacts(game: Game) {
    return this.cards(game, LocationType.Contacts)
  }

  tokens(game: Game, type: LocationType) {
    return this.material(game, MaterialType.LutherieToken).location(type).player(me)
  }

  woods(game: Game) {
    return this.material(game, MaterialType.ViolinToken).location(LocationType.WoodStock).player(me)
  }

  partners(game: Game, player = me) {
    return this.material(game, MaterialType.CharacterCard).location(LocationType.PartnerMusicians).player(player)
  }

  violins(game: Game) {
    return this.material(game, MaterialType.ViolinToken).id(me).location(LocationType.MusicianSlot)
  }

  heritage(game: Game) {
    return this.material(game, MaterialType.ViolinToken).location(LocationType.Heritage).player(me)
  }

  /** The lowest slot of the Noble n°1, the partner of the player: its bonus is a ducat. */
  nobleSlot(game: Game): Loc {
    return { type: LocationType.MusicianSlot, parent: this.card(game, 1).getIndex(), id: 2 }
  }

  /** The 4 musicians of the Master Luthier, with the extra cost of their column under them */
  masterMusicians(game: Game) {
    return this.material(game, MaterialType.CharacterCard).location(LocationType.MasterMusician)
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

  /** An action of the sheet music, its notes focused (and what it changes): the player resolves it with its button */
  resolve(key: string, from: number, to = from, marks: TutorialMark[] = []): Step {
    return {
      popup: { text: text(key), ...RIGHT },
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
      popup: { text: text('board-contacts'), ...BELOW },
      focus: (game) => ({ materials: [this.contacts(game)], ...ON_TOP })
    },
    {
      popup: { text: text('board-partners'), ...LEFT },
      focus: (game) => ({ materials: [this.cards(game, LocationType.PartnerMusicians), this.cards(game, LocationType.PartnerApprentices)], ...ON_RIGHT })
    },
    {
      popup: { text: text('board-hand'), ...ABOVE },
      focus: (game) => ({ materials: [this.cards(game, LocationType.PlayerHand)], ...ON_BOTTOM })
    },

    // ---------------------------------------------------------------- the sheet music: beats, lines, strength
    this.onSheetMusic('sheet-music', [mark(TutorialMark.SheetMusic), mark(TutorialMark.Beats)]),
    this.onSheetMusic('action-lines', [mark(TutorialMark.SheetMusic), mark(TutorialMark.ActionLines)]),
    this.onSheetMusic('note-strength', [], [0, 1]),

    // ---------------------------------------------------------------- changing the sheet music, one example for each change
    this.onSheetMusic('change-sheet-music', [mark(TutorialMark.SheetMusic), mark(TutorialMark.Studies)]),
    this.onSheetMusic('change-move', [mark(TutorialMark.NoteUpDown, { x: studyBeat, y: studyLine })], [studyBeat, studyBeat]),
    this.onSheetMusic('change-swap', [mark(TutorialMark.NoteSwap, { x: studyBeat, y: studyLine, z: craftingLine })], [studyBeat, studyBeat + 1]),
    this.onSheetMusic('change-shift', [mark(TutorialMark.SheetMusic), mark(TutorialMark.NotesShift)]),
    {
      popup: { text: text('change-none'), ...RIGHT },
      focus: () => ({ locations: [mark(TutorialMark.Studies)], ...ON_LEFT })
    },

    // ---------------------------------------------------------------- the Lutherie tokens, one area after the other
    {
      popup: { text: text('tokens'), ...RIGHT },
      focus: (game) => ({ materials: [this.tokens(game, LocationType.Reserve)], ...ON_LEFT })
    },
    {
      popup: { text: text('tokens-ducats'), ...RIGHT },
      focus: (game) => ({ materials: [this.tokens(game, LocationType.Ducats)], locations: [mark(TutorialMark.Ducats)], ...ON_LEFT })
    },
    {
      popup: { text: text('tokens-studies'), ...RIGHT },
      focus: () => ({ locations: [mark(TutorialMark.Studies)], ...ON_LEFT })
    },
    {
      popup: { text: text('tokens-wood'), ...RIGHT },
      focus: () => ({ locations: [mark(TutorialMark.WoodStock)], ...ON_LEFT })
    },
    lowerHand({
      popup: { text: text('sequence'), ...UNDER_HEADER },
      focus: () => ({ locations: [mark(TutorialMark.WorkshopSummary), mark(TutorialMark.ConservationSummary)], ...ON_BOTTOM }),
      move: { filter: isCustom(CustomMoveType.ChooseSequence, Sequence.Workshop) }
    }),

    // ---------------------------------------------------------------- Workshop: Wood, boosted by a card
    this.onSheetMusic('wood', [], [0, 1]),
    {
      popup: { text: text('wood-effect'), ...RIGHT },
      focus: (game) => ({
        materials: [this.notes(game).location(beats(0, 1)), this.tokens(game, LocationType.Ducats)],
        locations: [mark(TutorialMark.Ducats), mark(TutorialMark.WoodStock)],
        ...ON_LEFT
      })
    },
    // The help of the Master Luthier, told at the first purchase: the first time a ducat is spent (Ludo, 11/12/2026)
    {
      popup: { text: text('help-area'), ...BELOW },
      focus: () => ({ locations: [{ type: LocationType.TutorialMasterMark }], ...ON_TOP })
    },
    {
      popup: { text: text('boost'), ...RIGHT },
      focus: (game) => ({ materials: [this.card(game, 4), this.notes(game).location(beats(0, 1))], ...ON_LEFT }),
      move: { filter: this.isCard(4, LocationType.TurnDiscard) }
    },
    this.resolve('resolve-wood', 0, 1, [TutorialMark.Ducats, TutorialMark.WoodStock]),
    {
      popup: { text: text('wood-stock'), ...RIGHT },
      focus: (game) => ({ materials: [this.woods(game)], locations: [mark(TutorialMark.WoodStock)], ...ON_LEFT })
    },
    {
      popup: { text: text('wood-quality'), ...RIGHT },
      focus: (game) => ({ materials: [this.woods(game)], locations: [mark(TutorialMark.WoodStock)], ...ON_LEFT })
    },
    {
      popup: { text: text('wood-durability'), ...RIGHT },
      focus: (game) => ({ materials: [this.woods(game)], locations: [mark(TutorialMark.WoodStock)], ...ON_LEFT })
    },

    // ---------------------------------------------------------------- Study, Crafting
    {
      popup: { text: text('study'), ...RIGHT },
      focus: (game) => ({ materials: [this.notes(game).location(beats(2))], locations: [mark(TutorialMark.Studies)], ...ON_LEFT })
    },
    this.resolve('study-use', 2, 2, [TutorialMark.Studies]),
    {
      popup: { text: text('crafting'), ...TOP },
      focus: (game) => ({ materials: [this.notes(game).location(beats(3)), this.woods(game), this.partners(game)], ...ON_MIDDLE }),
      move: { filter: isCustom(CustomMoveType.Resolve) }
    },
    {
      popup: { text: text('crafting-slot'), ...LEFT },
      focus: (game) => ({ materials: [this.woods(game), this.card(game, 1)], locations: [this.nobleSlot(game)], ...ON_RIGHT }),
      move: { filter: (move, game) => this.isCraftingOnNoble(move, game) }
    },
    {
      popup: { text: text('violin'), ...LEFT },
      focus: (game) => ({ materials: [this.card(game, 1), this.violins(game)], ...ON_RIGHT })
    },
    {
      popup: { text: text('master-luthier'), ...BELOW },
      focus: (game) => ({ materials: [this.masterMusicians(game)], locations: this.masterCosts(), ...ON_TOP })
    },

    // ---------------------------------------------------------------- Wood again, Relation, Restoration
    this.resolve('wood-again', 4, 4, [TutorialMark.Ducats, TutorialMark.WoodStock]),
    {
      // The popup at the top: the partner musician whose Relation effect can be used stays in sight, lit (Ludo, 11/12/2026)
      popup: { text: text('relation'), ...TOP },
      focus: (game) => ({ materials: [this.notes(game).location(beats(5)), this.card(game, 1), this.violins(game)], ...ON_MIDDLE }),
      move: { filter: isCustom(CustomMoveType.Resolve) }
    },
    {
      popup: { text: text('draw'), ...UNDER_HEADER },
      move: { filter: isCustom(CustomMoveType.DrawCards) }
    },
    {
      popup: { text: text('contacts'), ...BELOW },
      focus: (game) => ({ materials: [this.contacts(game)], ...ON_TOP }),
      move: { filter: this.isCard(9, LocationType.PlayerHand) }
    },
    {
      popup: { text: text('restoration'), ...TOP },
      focus: (game) => ({ materials: [this.notes(game).location(beats(6)), this.card(game, 1), this.violins(game)], ...ON_MIDDLE }),
      move: { filter: isCustom(CustomMoveType.Resolve) }
    },
    {
      popup: { text: text('restore'), ...LEFT },
      focus: (game) => ({ materials: [this.card(game, 1), this.violins(game)], ...ON_RIGHT }),
      move: { filter: (move) => isMoveItemType(MaterialType.LutherieToken)(move) && move.location.type === LocationType.OnViolin }
    },

    // ---------------------------------------------------------------- end of the Workshop
    // The player validates before the Contacts are refilled, then once the discarded cards are spread: the turn then ends
    // on its own.
    // Every operation that follows the sheet music is shown on the help printed at the bottom of the board, the hand of the
    // player lowered, so that the players follow the whole Workshop on their board (Ludo, 11/12/2026).
    lowerHand({
      popup: { text: text('workshop-end'), ...FAR_RIGHT },
      focus: () => ({ locations: [mark(TutorialMark.WorkshopSummary)], ...ON_LEFT })
    }),
    lowerHand({
      popup: { text: text('end-of-turn-effect'), ...FAR_RIGHT },
      focus: (game) => ({ materials: [this.card(game, 1)], locations: [mark(TutorialMark.EndOfTurnEffect)], ...ON_LEFT })
    }),
    lowerHand({
      popup: { text: text('end-workshop'), ...FAR_RIGHT },
      focus: (game) => ({ materials: [this.contacts(game)], locations: [mark(TutorialMark.ContactsRefill)], ...ON_LEFT }),
      move: { filter: isCustom(CustomMoveType.Pass) }
    }),
    lowerHand({
      popup: { text: text('spread'), ...FAR_RIGHT },
      focus: (game) => this.endOfWorkshop(game),
      move: { filter: this.isCard(4, LocationType.Contacts) }
    }),
    // Once the card is placed, the violins wear then the woods age on their own: the violin and the wood stay in sight, for
    // the player to see them change in that order (Ludo, 11/12/2026: "le bois a vieilli avant que les violons s'usent").
    { focus: (game) => this.endOfWorkshop(game), move: { filter: isCustom(CustomMoveType.Pass), auto: true } },
    lowerHand({
      popup: { text: text('wear'), ...FAR_RIGHT },
      focus: (game) => ({ materials: [this.card(game, 1), this.violins(game)], locations: [mark(TutorialMark.Wear)], ...ON_LEFT })
    }),
    lowerHand({
      popup: { text: text('aging'), ...FAR_RIGHT },
      focus: (game) => ({ materials: [this.woods(game)], locations: [mark(TutorialMark.WoodStock), mark(TutorialMark.Aging)], ...ON_LEFT })
    }),

    // ---------------------------------------------------------------- Lionel: a Conservation, seen on his own area
    { popup: { text: text('opponent'), ...CENTRE } },
    { view: lionel, move: { player: lionel, filter: isCustom(CustomMoveType.ChooseSequence, Sequence.Conservation) } },
    { view: lionel, move: { player: lionel, filter: this.isCard(26, LocationType.PartnerApprentices) } },
    { view: lionel, move: { player: lionel, filter: isCustom(CustomMoveType.Pass) } },

    // ---------------------------------------------------------------- the player: a Conservation
    lowerHand({
      popup: { text: text('conservation'), ...UNDER_HEADER },
      focus: () => ({ locations: [mark(TutorialMark.ConservationSummary)], ...ON_BOTTOM }),
      move: { filter: isCustom(CustomMoveType.ChooseSequence, Sequence.Conservation) }
    }),
    // Each operation of the Conservation lights its box of the help printed at the bottom of the board, the hand lowered
    // (Ludo, 11/12/2026: "pour la phase conservation il faut que les joueurs voient le plateau joueur").
    lowerHand({
      popup: { text: text('heritage'), ...FAR_RIGHT },
      focus: (game) => ({
        materials: [this.heritage(game), this.tokens(game, LocationType.ReturnedTokens)],
        locations: [mark(TutorialMark.Heritage), mark(TutorialMark.HeritageSummary)],
        ...ON_LEFT
      })
    }),
    lowerHand({
      popup: { text: text('returned-tokens'), ...FAR_RIGHT },
      focus: (game) => ({
        materials: [this.tokens(game, LocationType.ReturnedTokens), this.tokens(game, LocationType.Ducats), this.tokens(game, LocationType.Studies)],
        locations: [mark(TutorialMark.Ducats), mark(TutorialMark.Studies), mark(TutorialMark.HeritageSummary)],
        ...ON_LEFT
      }),
      move: { filter: (move) => isMoveItemType(MaterialType.LutherieToken)(move) && move.location.type === LocationType.Ducats }
    }),
    lowerHand({ move: { filter: (move) => isMoveItemType(MaterialType.LutherieToken)(move) && move.location.type === LocationType.Studies } }),
    lowerHand({
      popup: { text: text('apprentice'), ...FAR_RIGHT },
      focus: (game) => ({
        materials: [this.card(game, 15), this.notes(game).location(beats(3, 5))],
        locations: [mark(TutorialMark.ApprenticesSummary)],
        ...ON_LEFT
      }),
      move: { filter: this.isCard(15, LocationType.PartnerApprentices) }
    }, 3.5),
    lowerHand({
      popup: { text: text('musicians'), ...FAR_RIGHT },
      focus: (game) => ({ materials: [this.partners(game)], locations: [mark(TutorialMark.MusiciansSummary)], ...ON_LEFT }),
      move: { filter: isCustom(CustomMoveType.Pass) }
    }),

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
