import { css } from '@emotion/react'
import { faCircleQuestion } from '@fortawesome/free-regular-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { usePlay, usePlayerId } from '@gamepark/react-game'
import { MaterialMove } from '@gamepark/rules-api'
import { useTranslation } from 'react-i18next'
import { playerColors } from '../panels/playerColors'
import { BoardActions } from './BoardActions'
import { useAreaName } from './useAreaName'
import { boardHeight, boardWidth } from '../locators/TableLayout'

/**
 * The name of the owner of the board displayed, on its top left corner, in their colour: everyone sees at once whose board
 * it is (Ludo, 20/11/2026). Next to it, a button opens the help of the board: the hand lies over the help printed on it, and
 * nothing else tells that the board can be clicked (Ludo, 04/12/2026).
 */
export const BoardOwner = ({ player, help }: { player: PlayerColor; help?: MaterialMove }) => {
  const { t } = useTranslation()
  const play = usePlay()
  const name = useAreaName(player)
  const me = usePlayerId<PlayerColor>()
  return (
    <div css={corner}>
      <span css={[label, { background: playerColors[player] }]}>{name}</span>
      {help && (
        <button type="button" css={[label, helpButton]} onClick={() => play(help, { transient: true })}>
          <FontAwesomeIcon icon={faCircleQuestion} /> {t('help.button')}
        </button>
      )}
      {player === me && <BoardActions />}
    </div>
  )
}

const corner = css`
  position: absolute;
  left: ${-boardWidth / 2 + 0.6}em;
  top: ${-boardHeight / 2 + 0.6}em;
  display: flex;
  gap: 0.4em;
  pointer-events: none;
`

const label = css`
  display: inline-block;
  padding: 0.15em 0.6em;
  border-radius: 0.3em;
  color: white;
  font-weight: bold;
  white-space: nowrap;
  box-shadow: 0 0.05em 0.2em rgba(0, 0, 0, 0.6);
`

const helpButton = css`
  border: none;
  background: #f3e6cc;
  color: #3b2412;
  font-family: inherit;
  font-size: 1em;
  pointer-events: auto;
  cursor: pointer;
  &:hover {
    background: white;
  }
`
