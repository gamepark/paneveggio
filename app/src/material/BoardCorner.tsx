import { css } from '@emotion/react'
import { faQuestion } from '@fortawesome/free-solid-svg-icons'
import { MaterialMove } from '@gamepark/rules-api'
import { boardWidth, topBandY } from '../locators/TableLayout'
import { BoardActions } from './BoardActions'
import { MenuButton } from './MenuButton'

/**
 * The top left corner of the board displayed: a button opens the help of the board, as the hand lies over the help printed
 * on it and nothing else tells that the board can be clicked (Ludo, 04/12/2026); next to it on the board of the player, the
 * buttons that end a step. The name of the owner is not written there any more (review of Romain, 09/12/2026).
 */
export const BoardCorner = ({ help, mine }: { help?: MaterialMove; mine: boolean }) => (
  <>
    {help && <MenuButton move={help} options={{ transient: true }} icon={faQuestion} label="help.button" size={1.3} x={-boardWidth / 2 + 1.2} y={topBandY} />}
    {mine && (
      <div css={corner}>
        <BoardActions />
      </div>
    )}
  </>
)

const corner = css`
  left: ${-boardWidth / 2 + 2.3}em;
  top: ${topBandY}em;
  transform: translateY(-50%);
  display: flex;
  gap: 0.4em;
  pointer-events: none;
`
