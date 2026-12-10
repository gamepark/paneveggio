import { faAnglesLeft, faAnglesRight, faArrowDown, faArrowUp, faCheck, faRightLeft } from '@fortawesome/free-solid-svg-icons'
import { BEATS } from '@gamepark/paneveggio/logic/SheetMusic'
import { CustomMoveType, NoteMove, NoteMoveType } from '@gamepark/paneveggio/material/CustomMoveType'
import { CustomMove, MaterialMove } from '@gamepark/rules-api'
import { Study } from '../images/Images'
import { boardHeight, boardWidth } from '../locators/TableLayout'
import { MenuButton } from './MenuButton'

type Move = CustomMove<CustomMoveType, NoteMove>

/** Between two beats and between two lines of the staff, in cm (SheetMusicLocator). */
const beatPitch = boardWidth * 0.069
const linePitch = boardHeight * 0.0776
const middleLine = 2
/** The buttons are small discs around the note, at least 1 cm apart: they never overlap. */
const size = 0.85
const reach = 1.1

/**
 * The moves of a note of the sheet music (RULES p. 9), always around the note (review of Romain, 09/12/2026: a click on a
 * note opens its help): one line up, one line down, and the swap with the next note, halfway to it ("La première et la
 * dernière note sont considérées comme des notes qui se suivent": the swap of the last note is on its right). `line` and
 * `nextLine` are the lines of the note and of the next one, from the top. Rameau n°23: the study to put on the note.
 * The action being played is resolved on its last note, at its top right, halfway between two lines of the staff (review
 * of Romain, 09/12/2026). The button tells the time of the action (review of Romain, 10/12/2026).
 */
export const NoteMenu = ({ beat, line, nextLine, moves, study, resolve, time }: { beat: number; line: number; nextLine: number; moves: Move[]; study?: MaterialMove; resolve?: MaterialMove; time?: number }) => {
  const find = (type: NoteMoveType) => moves.find((move) => move.data?.type === type && move.data.beat === beat)
  const up = find(NoteMoveType.Up)
  const down = find(NoteMoveType.Down)
  const swap = find(NoteMoveType.Swap)
  // The swap of the last note stays clear of the right shift of the sheet music, at the height of the middle line.
  const swapPosition = beat < BEATS - 1 ? { x: beatPitch / 2, y: ((nextLine - line) * linePitch) / 2 } : { x: 1, y: line === middleLine ? 1 : 0 }
  return (
    <>
      {up && <MenuButton move={up} icon={faArrowUp} label="note.up" size={size} x={0} y={-reach} />}
      {down && <MenuButton move={down} icon={faArrowDown} label="note.down" size={size} x={0} y={reach} />}
      {swap && <MenuButton move={swap} icon={faRightLeft} label="note.swap-next" size={size} {...swapPosition} />}
      {resolve && <MenuButton move={resolve} icon={faCheck} label="button.resolve" values={{ time }} labelVisible x={1.2} y={-linePitch / 2} />}
      {study && <MenuButton move={study} icon={Study} label="note.study" size={size} x={0} y={-reach} />}
    </>
  )
}

/** On the player board (cm from its centre): left and right of the staff, at the height of its middle line. */
const staffY = 21 * (0.303 - 0.5)

/** Shift all the notes one beat left or right: the first note becomes the last one, or the reverse (RULES p. 9). */
export const ShiftMenu = ({ left, right }: { left?: Move; right?: Move }) => (
  <>
    {left && <MenuButton move={left} icon={faAnglesLeft} label="note.shift-left" size={1.2} x={29 * (0.31 - 0.5)} y={staffY} />}
    {right && <MenuButton move={right} icon={faAnglesRight} label="note.shift-right" size={1.2} x={29 * (0.81 - 0.5)} y={staffY} />}
  </>
)
