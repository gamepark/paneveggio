/** @jsxImportSource @emotion/react */
import { css } from '@emotion/react'
import { Location } from '@gamepark/rules-api'
import { useId } from 'react'
import { beatPitch, linePitch, markArea, notePadding, noteRadius, sideArrowX, TutorialMark } from './TutorialMark'

import { gold, outline, shiftLeftColor } from './tutorialColors'

/**
 * What a tutorial mark draws (see TutorialMark): nothing for a part of the board, which is only lit and outlined, or
 * the arrows of an example. The drawings are in cm, the unit of the table.
 */
export const TutorialMarkContent = ({ location }: { location: Location }) => {
  const { width, height } = markArea(location)
  switch (location.id) {
    case TutorialMark.Beats:
      return <Beats width={width} height={height} />
    case TutorialMark.NoteUpDown:
      return <NoteUpDown width={width} height={height} />
    case TutorialMark.NoteSwap:
      return <NoteSwap width={width} height={height} first={location.y ?? 0} second={location.z ?? 0} />
    case TutorialMark.NotesShift:
      return <NotesShift width={width} height={height} />
    default:
      return null
  }
}

type Size = { width: number; height: number }

/** An SVG drawn in cm over the whole mark, with an arrow head to put at the end of its lines */
const Drawing = ({ width, height, glow, children }: Size & { glow?: boolean; children: (arrow: string, leftArrow: string) => React.ReactNode }) => {
  const id = useId()
  return (
    <svg css={[drawing, glow && glowing]} viewBox={`0 0 ${width} ${height}`}>
      <defs>
        {[gold, shiftLeftColor].map((color, index) => (
          <marker key={color} id={id + index} viewBox="0 0 10 10" refX="7" refY="5" markerWidth="3" markerHeight="3" orient="auto-start-reverse">
            <path d="M 0 0 L 10 5 L 0 10 z" fill={color} stroke={outline} strokeWidth="1" />
          </marker>
        ))}
      </defs>
      {children(`url(#${id}0)`, `url(#${id}1)`)}
    </svg>
  )
}

type ArrowProps = { d: string; head: string; both?: boolean; color?: string; dashed?: boolean }

const Arrow = ({ d, head, both, color = gold, dashed }: ArrowProps) => (
  <>
    <path d={d} fill="none" stroke={outline} strokeWidth={0.34} strokeLinecap="round" strokeDasharray={dashed ? '0.3 0.18' : undefined} />
    <path
      d={d}
      fill="none"
      stroke={color}
      strokeWidth={0.2}
      strokeLinecap="round"
      strokeDasharray={dashed ? '0.3 0.18' : undefined}
      markerEnd={head}
      markerStart={both ? head : undefined}
    />
  </>
)

/** Where a note can go: a dashed circle */
const Ghost = ({ x, y }: { x: number; y: number }) => (
  <circle cx={x} cy={y} r={noteRadius} fill="rgba(242, 183, 5, 0.25)" stroke={gold} strokeWidth={0.08} strokeDasharray="0.2 0.12" />
)

/** The numbers of the 7 beats, above their columns, and an arrow from left to right under them */
const Beats = ({ width, height }: Size) => (
  <Drawing width={width} height={height}>
    {(head) => (
      <>
        {[0, 1, 2, 3, 4, 5, 6].map((beat) => (
          <text key={beat} x={1 + beat * beatPitch} y={0.65} css={number}>
            {beat + 1}
          </text>
        ))}
        <Arrow d={`M 0.4 1.1 H ${width - 0.4}`} head={head} />
      </>
    )}
  </Drawing>
)

/**
 * The note in the middle moves to the line above or to the line below. The arrow up is on its left and the arrow down on
 * its right: the notes of the beats next to it, one line apart, are on the other sides (Ludo, 11/12/2026: "les flèches ne
 * sont pas toutes bien faites").
 */
const NoteUpDown = ({ width, height }: Size) => {
  const x = width / 2
  const y = height / 2
  const reach = noteRadius + 0.1
  // The arrow ends vertical, so that its head points up or down (Ludo, 12/12/2026: "les têtes des flèches monter
  // descendre, elles sont pas dans le sens voulu")
  const sideArrow = (side: 1 | -1, direction: 1 | -1) => {
    const out = x + side * sideArrowX
    return `M ${x + side * reach} ${y} Q ${out} ${y}, ${out} ${y + direction * (linePitch - 0.25)}`
  }
  return (
    <Drawing width={width} height={height}>
      {(head) => (
        <>
          <Ghost x={x} y={y - linePitch} />
          <Ghost x={x} y={y + linePitch} />
          <Arrow d={sideArrow(-1, -1)} head={head} />
          <Arrow d={sideArrow(1, 1)} head={head} />
        </>
      )}
    </Drawing>
  )
}

/** The first note goes to the beat of the second one, on its own line, and the second one to the beat of the first one */
const NoteSwap = ({ width, height, first, second }: Size & { first: number; second: number }) => {
  const top = Math.min(first, second)
  const y1 = notePadding + (first - top) * linePitch
  const y2 = notePadding + (second - top) * linePitch
  const x1 = notePadding
  const x2 = width - notePadding
  return (
    <Drawing width={width} height={height}>
      {(head) => (
        <>
          <Ghost x={x2} y={y1} />
          <Ghost x={x1} y={y2} />
          {/* Each note arcs to its new beat, away from the other note: the two arrows do not cross */}
          <Arrow d={swapArc(x1, x2, y1, y1 < y2 ? -1 : 1)} head={head} />
          <Arrow d={swapArc(x2, x1, y2, y2 < y1 ? -1 : 1)} head={head} />
        </>
      )}
    </Drawing>
  )
}

/** An arc on a line, from a note to the place of the other one, bulging up (-1) or down (1) */
const swapArc = (from: number, to: number, y: number, bulge: 1 | -1) => {
  const direction = Math.sign(to - from)
  const start = from + direction * (noteRadius * 0.7)
  const end = to - direction * (noteRadius * 0.7)
  return `M ${start} ${y + bulge * noteRadius * 0.7} Q ${(from + to) / 2} ${y + bulge * (noteRadius + 0.9)} ${end} ${y + bulge * noteRadius * 0.7}`
}

/**
 * Every note a beat to the right, in gold, or a beat to the left, dashed in blue (Ludo, 12/12/2026: the arrow coming back
 * from the last note to the first one was not seen). The text shows the same arrows (GameText shiftRight, shiftLeft).
 */
const NotesShift = ({ width, height }: Size) => (
  <Drawing width={width} height={height} glow>
    {(head, leftHead) => (
      <>
        {[0, 1, 2, 3, 4, 5].map((beat) => (
          <Arrow
            key={`left${beat}`}
            d={`M ${0.75 + (beat + 1) * beatPitch} 0.9 H ${1.25 + beat * beatPitch}`}
            head={leftHead}
            color={shiftLeftColor}
            dashed
          />
        ))}
        {[0, 1, 2, 3, 4, 5].map((beat) => (
          <Arrow key={`right${beat}`} d={`M ${1.25 + beat * beatPitch} 2.05 H ${0.75 + (beat + 1) * beatPitch}`} head={head} />
        ))}
      </>
    )}
  </Drawing>
)

const drawing = css`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
`

/** Arrows that shine, to be seen at once */
const glowing = css`
  filter: drop-shadow(0 0 0.1em #fff8d0) drop-shadow(0 0 0.25em #f2b705);
`

const number = css`
  font-size: 0.7px;
  font-weight: bold;
  fill: ${gold};
  stroke: ${outline};
  stroke-width: 0.12px;
  paint-order: stroke;
  text-anchor: middle;
`
