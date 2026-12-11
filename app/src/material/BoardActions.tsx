import { css } from '@emotion/react'
import { CustomMoveType, Sequence } from '@gamepark/paneveggio/material/CustomMoveType'
import { RuleId } from '@gamepark/paneveggio/rules/RuleId'
import { ItemMenuButton, useLegalMoves, useRules } from '@gamepark/react-game'
import { isCustomMoveType, MaterialMove, MaterialRules } from '@gamepark/rules-api'
import { useTranslation } from 'react-i18next'
import { faMusic } from '@fortawesome/free-solid-svg-icons'
import { ActionCrafting } from '../images/Images'
import { boardHeight, sequenceButtonX } from '../locators/TableLayout'
import { MenuButton } from './MenuButton'
import { tutorialShine, useTutorialShine } from '../tutorial/useTutorialShine'
import { gold, goldLight, wood, woodDark, woodLight } from '../theme'

/**
 * The main buttons of the header, again on the board of the player, close to the sheet music (review of Romain, 04/12/2026:
 * what can be done from the header can be done from the table too): their words are always written, in the colours of
 * the buttons of the material (MenuButton).
 */
export const BoardActions = () => {
  const { t } = useTranslation()
  const rule = useRules<MaterialRules>()?.game.rule?.id
  const moves = useLegalMoves<MaterialMove>()
  return (
    <>
      {moves.map((move) => {
        const action = getAction(move, rule)
        return (
          action && (
            <BoardActionButton key={action} move={move}>
              {t(`board.action.${action}`)}
            </BoardActionButton>
          )
        )
      })}
    </>
  )
}

/** A button of the header on the board, which shines when the tutorial waits for its move (useTutorialShine) */
const BoardActionButton = ({ move, children }: { move: MaterialMove; children: string }) => {
  const shine = useTutorialShine([move])
  return (
    <ItemMenuButton move={move} css={[button, shine && tutorialShine]}>
      {children}
    </ItemMenuButton>
  )
}

/**
 * The choice of the sequence of the turn, at the end of its line of the help printed at the bottom of the board, "Atelier"
 * above "Conservation" (review of Romain, 09/12/2026): at 91.8 % of the width, right of the last drawing of the Workshop.
 * A music note for the Workshop, which plays the sheet music; a violin for the Conservation, which sends the violins to the
 * Heritage (the violin of the game: Font Awesome has none in its free icons).
 */
export const SequenceButtons = ({ moves }: { moves: MaterialMove[] }) => (
  <>
    {moves.filter(isCustomMoveType(CustomMoveType.ChooseSequence)).map((move) => {
      const workshop = move.data === Sequence.Workshop
      return (
        <MenuButton
          key={move.data}
          move={move}
          icon={workshop ? faMusic : ActionCrafting}
          glyph
          labelVisible
          size={2.2}
          label={`board.action.${workshop ? 'workshop' : 'conservation'}`}
          x={sequenceButtonX}
          y={boardHeight * ((workshop ? 0.758 : 0.901) - 0.5)}
        />
      )
    })}
  </>
)

const getAction = (move: MaterialMove, rule?: RuleId): string | undefined => {
  if (isCustomMoveType(CustomMoveType.Pass)(move)) {
    switch (rule) {
      case RuleId.Conservation:
      case RuleId.FinalSheetMusic:
      case RuleId.FinalApprentices:
        return 'done'
      // Passing or skipping an action stays in the header.
      default:
        return undefined
    }
  }
  return undefined
}


/** In the row of the name of the board, not placed around its centre as the other buttons of the menu. */
const button = css`
  transform: none;
  width: auto;
  height: auto;
  padding: 0.15em 0.7em;
  border: 0.08em solid ${gold};
  border-radius: 1em;
  background: linear-gradient(${woodLight}, ${wood} 60%, ${woodDark});
  color: ${goldLight};
  font-family: inherit;
  font-size: 1em;
  font-weight: bold;
  white-space: nowrap;
  box-shadow: 0 0.1em 0.3em rgba(0, 0, 0, 0.6);
  pointer-events: auto;
  &:hover {
    border-color: ${goldLight};
    color: white;
    box-shadow:
      0 0 0.4em ${gold},
      0 0.15em 0.3em rgba(0, 0, 0, 0.6);
  }
`
