import { faAnglesLeft, faAnglesRight, faArrowDown, faArrowLeft, faArrowRight, faArrowUp, faCheck, faHandBackFist, faXmark } from '@fortawesome/free-solid-svg-icons'
import { CustomMoveType, NoteMove } from '@gamepark/paneveggio/material/CustomMoveType'
import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { useDraggedItem, usePlay, useRules } from '@gamepark/react-game'
import { CustomMove, MaterialMove, MaterialRules } from '@gamepark/rules-api'
import { useEffect } from 'react'
import { Study } from '../images/Images'
import { boardHeight, boardWidth } from '../locators/TableLayout'
import { MenuButton } from './MenuButton'

type Move = CustomMove<CustomMoveType, NoteMove>
type Rules = MaterialRules<PlayerColor, MaterialType, LocationType>

/** Between two lines of the staff, in cm (SheetMusicLocator). */
const linePitch = boardHeight * 0.0776
/** The button that selects a note, above it: the notes are 2 cm apart, the buttons never overlap. */
const selectSize = 1.4
const selectReach = 1.45
/**
 * The buttons that move the note selected, around it, and the one that unselects it, on the note itself: as large as the
 * others and as far as can be from each of them, 4 mm away, for a finger on a phone (review of Romain, 14/12/2026).
 */
const moveSize = 1.5
const moveReach = 1.9
const rameauSize = 0.85
const rameauReach = 1.1

/** The moves of one note: one line up or down, the place of the note on its left or on its right (which takes its place). */
export type NoteMoves = { up?: Move; down?: Move; left?: Move; right?: Move }

type Props = {
  /** The index of the note. */
  note: number
  moves: NoteMoves
  selected: boolean
  /** Another note is selected: this one cannot be. */
  otherSelected: boolean
  study?: MaterialMove
  resolve?: MaterialMove
  time?: number
}

/**
 * The moves of a note of the sheet music (RULES p. 9; review of Romain, 11/12/2026): the note is dragged, or selected with
 * the button above it, which then gives way to a button per move around the note and to the button that unselects it,
 * while the buttons of the other notes go away. "La première et la dernière note sont considérées comme des notes qui se
 * suivent": the last note moved right becomes the first one. The selection is local, and stays while the note moves.
 * Rameau n°23: the study to put on the note. The action being played is resolved on its last note, at its top right,
 * halfway between two lines of the staff (review of Romain, 09/12/2026). The button tells the time of the action (review
 * of Romain, 10/12/2026).
 */
export const NoteMenu = ({ note, moves, selected, otherSelected, study, resolve, time }: Props) => {
  const play = usePlay()
  const rules = useRules<Rules>()
  const dragging = useDraggedItem()?.type === MaterialType.NoteToken
  const { up, down, left, right } = moves
  const canMove = !!(up || down || left || right)
  const notes = rules?.material(MaterialType.NoteToken)
  const select = () => notes && play(notes.index(note).selectItem(), { transient: true })
  const unselect = () => notes && play(notes.index(note).unselectItem(), { transient: true })
  // A note dragged or that cannot move any more (no study left, end of the step) is unselected.
  const outdated = selected && (dragging || !canMove)
  useEffect(() => {
    if (outdated && rules) play(rules.material(MaterialType.NoteToken).index(note).unselectItem(), { transient: true })
  }, [outdated, rules, note, play])
  return (
    <>
      {canMove && !selected && !otherSelected && !dragging && <MenuButton onClick={select} icon={faHandBackFist} label="note.select" size={selectSize} x={0} y={-selectReach} />}
      {selected && up && <MenuButton move={up} icon={faArrowUp} label="note.up" size={moveSize} x={0} y={-moveReach} />}
      {selected && down && <MenuButton move={down} icon={faArrowDown} label="note.down" size={moveSize} x={0} y={moveReach} />}
      {selected && left && <MenuButton move={left} icon={faArrowLeft} label="note.left" size={moveSize} x={-moveReach} y={0} />}
      {selected && right && <MenuButton move={right} icon={faArrowRight} label="note.right" size={moveSize} x={moveReach} y={0} />}
      {selected && canMove && <MenuButton onClick={unselect} icon={faXmark} label="note.unselect" size={moveSize} highlight x={0} y={0} />}
      {resolve && <MenuButton move={resolve} icon={faCheck} label="button.resolve" values={{ time }} labelVisible x={1.2} y={-linePitch / 2} />}
      {study && <MenuButton move={study} icon={Study} label="note.study" size={rameauSize} x={0} y={-rameauReach} />}
    </>
  )
}

/** On the player board (cm from its centre): under the last line of the staff, at the bottom of its parchment, at both ends of it. */
const shiftY = boardHeight * (0.5 - 0.5)

/**
 * Shift all the notes one beat left or right: the first note becomes the last one, or the reverse (RULES p. 9). Their
 * words are always written, on the outer side of each button (review of Romain, 11/12/2026).
 */
export const ShiftMenu = ({ left, right }: { left?: Move; right?: Move }) => (
  <>
    {left && <MenuButton move={left} icon={faAnglesLeft} label="note.shift-left" labelVisible labelPosition="left" x={boardWidth * (0.31 - 0.5)} y={shiftY} />}
    {right && <MenuButton move={right} icon={faAnglesRight} label="note.shift-right" labelVisible x={boardWidth * (0.81 - 0.5)} y={shiftY} />}
  </>
)
