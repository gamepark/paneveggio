import { boardHeight, boardWidth } from '../locators/TableLayout'

/**
 * What the tutorial lights or draws on a player board (LocationType.TutorialMark, id): a part of the board, lit as the
 * focus darkens the rest of it, or an arrow showing an example on the sheet music.
 */
export enum TutorialMark {
  /** The whole sheet music: the action lines and the 7 beats */
  SheetMusic = 1,
  /** The beats numbered from 1 to 7 above the sheet music, and an arrow: it is read from left to right */
  Beats,
  /** The 5 action lines: their icons and the summary of their effects printed on their left */
  ActionLines,
  /** A note moved up or down a line: x = its beat, y = its line */
  NoteUpDown,
  /** 2 notes that follow each other swap their beats, each one keeping its line: x = the first beat, y and z = their lines */
  NoteSwap,
  /** Every note shifted a beat to the right, the last one becoming the first */
  NotesShift,
  Ducats,
  WoodStock,
  Studies,
  Heritage,
  /** The columns of some beats, from x to z: the notes on them, lit with the paper around them */
  NoteColumns,
  /** The help printed at the bottom right of the board: the Workshop sequence, and under it the Conservation one */
  WorkshopSummary,
  ConservationSummary,
  /** The boxes of the Workshop line of that help, from left to right after the sheet music: the end of the Workshop */
  EndOfTurnEffect,
  ContactsRefill,
  SpreadDiscards,
  Wear,
  Aging,
  /** The boxes of the Conservation line of that help */
  HeritageSummary,
  ApprenticesSummary,
  MusiciansSummary
}

/** Where the notes go on the board, in % of its width and height (as SheetMusicLocator) */
export const beatX = (beat: number) => 35.9 + beat * 6.9
export const lineY = (line: number) => 14.8 + line * 7.76
/** The distance between 2 beats, and between 2 lines, in cm */
export const beatPitch = (6.9 * boardWidth) / 100
export const linePitch = (7.76 * boardHeight) / 100
export const noteRadius = 0.65
/** Room around a note in a drawing: its radius and a little more for the arrows */
export const notePadding = 0.8
/** The arrows of a note moved up or down are drawn on its right, this far from its centre */
export const sideArrowX = 1.1

type Area = { x: number; y: number; width: number; height: number }

/** The parts of the board, measured on its image: their centre in % of the board, their size in cm */
const areas: Partial<Record<TutorialMark, Area>> = {
  [TutorialMark.SheetMusic]: { x: 53.75, y: 29.5, width: 16.1, height: 9 },
  [TutorialMark.Beats]: { x: 56.6, y: 9.6, width: 14, height: 1.5 },
  [TutorialMark.ActionLines]: { x: 20.5, y: 29.75, width: 7.5, height: 8.9 },
  // Taller than the beats upward: the lit hole holds the shift to the left above the shift to the right
  [TutorialMark.NotesShift]: { x: 56.6, y: 7, width: 14, height: 2.6 },
  [TutorialMark.Ducats]: { x: 14.25, y: 59, width: 7.4, height: 2.3 },
  [TutorialMark.WoodStock]: { x: 41, y: 59, width: 8.1, height: 2.3 },
  [TutorialMark.Studies]: { x: 67.75, y: 59, width: 7.4, height: 2.3 },
  [TutorialMark.Heritage]: { x: 89, y: 34.5, width: 3.8, height: 12.8 },
  [TutorialMark.WorkshopSummary]: { x: 63, y: 75, width: 20.3, height: 3.15 },
  [TutorialMark.ConservationSummary]: { x: 63, y: 90, width: 20.3, height: 3.15 },
  // Measured on the image of the board (player-fr.webp, 2900 × 2100): its title and its drawing
  [TutorialMark.EndOfTurnEffect]: { x: 49, y: 75, width: 2.4, height: 3.15 },
  [TutorialMark.ContactsRefill]: { x: 58.3, y: 75, width: 3.1, height: 3.15 },
  [TutorialMark.SpreadDiscards]: { x: 70.6, y: 75, width: 2.7, height: 3.15 },
  [TutorialMark.Wear]: { x: 78.6, y: 75, width: 1.6, height: 3.15 },
  [TutorialMark.Aging]: { x: 85.75, y: 75, width: 2.5, height: 3.15 },
  [TutorialMark.HeritageSummary]: { x: 42.8, y: 90.5, width: 5.4, height: 3.15 },
  [TutorialMark.ApprenticesSummary]: { x: 57.7, y: 90.5, width: 2.8, height: 3.15 },
  [TutorialMark.MusiciansSummary]: { x: 71.5, y: 90.5, width: 2.8, height: 3.15 }
}

type MarkLocation = { id?: unknown; x?: number; y?: number; z?: number }

/** The place and the size of a mark on the board */
export function markArea({ id, x = 0, y = 0, z = 0 }: MarkLocation): Area {
  switch (id) {
    case TutorialMark.NoteUpDown:
      return { x: beatX(x), y: lineY(y), width: 2 * (sideArrowX + notePadding), height: 2 * linePitch + 2 * notePadding }
    case TutorialMark.NoteSwap:
      return {
        x: beatX(x + 0.5),
        y: lineY((y + z) / 2),
        width: beatPitch + 2 * notePadding,
        height: Math.abs(y - z) * linePitch + 2 * notePadding
      }
    case TutorialMark.NoteColumns:
      return { x: beatX((x + z) / 2), y: lineY(2), width: (z - x) * beatPitch + 2 * notePadding, height: 4 * linePitch + 2 * notePadding }
    default:
      return areas[id as TutorialMark] ?? { x: 50, y: 50, width: 1, height: 1 }
  }
}

/** The marks that light a part of the board, outlined; the others are arrows */
// The shift arrows are outlined like an area: they are lit on the board (Ludo, 12/12/2026: "mettre les flèches en lumière")
export const isArea = (id: unknown) => id !== TutorialMark.NoteUpDown && id !== TutorialMark.NoteSwap && id !== TutorialMark.Beats

/**
 * The steps of the tutorial during which the hand of the player is moved, and by how many cm, so that it does not hide the help printed at
 * the bottom of the board (Ludo, 11/12/2026: when choosing between Workshop and Conservation, "les cartes de la main gênent"): lowered
 * (y), or shifted to the left (x) when its cards must stay readable (Romain, 18/12/2026: the apprentice to train)
 */
export const handMovedSteps = new WeakMap<object, { x?: number; y?: number }>()

/** The steps of the tutorial during which the panel of a player shines, to show where to click to display their area */
export const panelShiningSteps = new WeakMap<object, number>()
