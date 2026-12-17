import { css, keyframes } from '@emotion/react'
import { faEye } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { Counters, StyledPlayerPanel, useLegalMoves, useMaterialContext, usePlay, usePlayerId, usePlayers, useRules } from '@gamepark/react-game'
import { computeScore, currentScore, stradivariusScore } from '@gamepark/paneveggio/logic/Scoring'
import { activityLevel, stradivarius } from '@gamepark/paneveggio/logic/Solo'
import { Table } from '@gamepark/paneveggio/logic/Table'
import { MaterialMove, MaterialMoveBuilder, MaterialRules } from '@gamepark/rules-api'
import { ReactNode } from 'react'
import { createPortal } from 'react-dom'
import { CardBack, Ducat, lutherieImages, Note, PanelBackground, Star, Study, violinImages, Wood } from '../images/Images'
import { useTranslation } from 'react-i18next'
import { targetArea } from '../locators/AreaOwner'
import { getDisplayedPlayer } from '../locators/TableLayout'
import { ink, parchment } from '../theme'
import { useTutorialShiningPanel } from '../tutorial/useTutorialShine'

/**
 * The panels are in a column on the left of the screen (review of Romain, 10/12/2026).
 * A click on a panel displays that player area large (decision of 19/11/2026). The panel of the area displayed large
 * is outlined; an eye button sticks out from under each of the others.
 * While the player can play in the area of another player (restore or craft a violin there, swap a Contact…), the panel of
 * that player glows: their area is not displayed (Ludo, 04/12/2026).
 * Counters (decision D6, as on BGA): the score, then violins crafted /12, ducats, studies, woods in stock, cards in hand,
 * and the Lutherie tokens left in reserve (Ludo, 23/11/2026).
 * The score is the Prestige of the violins minus the help during the game, the final scoring once it is over.
 */
export const PlayerPanels = () => {
  const players = usePlayers<PlayerColor>({ sortFromMe: true })
  const rules = useRules<MaterialRules<PlayerColor, MaterialType, LocationType>>()
  const me = usePlayerId<PlayerColor>()
  const play = usePlay()
  const context = useMaterialContext<PlayerColor, MaterialType, LocationType>()
  const legalMoves = useLegalMoves<MaterialMove<PlayerColor, MaterialType, LocationType>>()
  const shiningPanel = useTutorialShiningPanel()
  const root = document.getElementById('root')
  if (!root || !rules) {
    return null
  }
  const displayed = getDisplayedPlayer(rules, me)
  const bot = stradivarius(rules.game)
  const table = new Table(rules)
  const over = rules.isOver()
  const targets = new Set(legalMoves.map((move) => targetArea(move, context)))
  // The tutorial makes a panel glow the same way, to show where to click to display an area
  const isTarget = (player: PlayerColor) => player !== me && player !== displayed && (targets.has(player) || player === shiningPanel)
  const display = (player: PlayerColor) => play(MaterialMoveBuilder.changeView(player), { transient: true })

  return createPortal(
    <>
      {players.map((player, index) => (
        <PanelSlot key={player.id} index={index} onView={player.id !== displayed ? () => display(player.id) : undefined}>
          <StyledPlayerPanel
            player={player}
            activeRing
            mainCounter={{ image: Star, value: over ? computeScore(rules, player.id).total : currentScore(rules, player.id) }}
            counters={[
              { image: violinImages[player.id], value: `${table.madeViolins(player.id).length}/12` },
              { image: Ducat, value: table.ducats(player.id).length },
              { image: Study, value: table.studies(player.id).length },
              { image: Wood, value: table.woods(player.id).length },
              { image: CardBack, value: table.hand(player.id).length },
              { image: lutherieImages[player.id], value: table.reserve(player.id).length }
            ]}
            countersPerLine={3}
            backgroundImage={PanelBackground}
            onClick={() => display(player.id)}
            css={[clickable, player.id === displayed && displayedPanel, isTarget(player.id) && targetPanel]}
          />
        </PanelSlot>
      ))}
      {bot !== undefined && (
        <PanelSlot index={players.length} onView={bot !== displayed ? () => display(bot) : undefined}>
          <StradivariusPanel bot={bot} displayed={bot === displayed} target={isTarget(bot)} onClick={() => display(bot)} />
        </PanelSlot>
      )}
    </>,
    root
  )
}

/** The place of a panel in the column, and the eye button under it when its area is not the one displayed. */
const PanelSlot = ({ index, onView, children }: { index: number; onView?: () => void; children: ReactNode }) => (
  <div css={panelPosition(index)}>
    {children}
    {onView && (
      <button css={eye} onClick={onView}>
        <FontAwesomeIcon icon={faEye} />
      </button>
    )}
  </div>
)

/** The panels are far enough apart for the eye button of each one (TableLayout.panelSpot follows the same column). */
const panelPosition = (index: number) => css`
  position: absolute;
  left: 1em;
  top: ${8.5 + index * 20}em;
  width: 28em;
  isolation: isolate;
`

/**
 * Solo: the panel of Stradivarius, who has no seat (no avatar, no timer): his score, his violins crafted /12, his level of
 * activity, ducats, studies, cards of his line of Contacts and Lutherie tokens left in reserve.
 */
const StradivariusPanel = ({ bot, displayed, target, onClick }: { bot: PlayerColor; displayed: boolean; target: boolean; onClick: () => void }) => {
  const { t } = useTranslation()
  const rules = useRules<MaterialRules<PlayerColor, MaterialType, LocationType>>()!
  const table = new Table(rules)
  const score = rules.isOver() ? stradivariusScore(rules, bot).total : currentScore(rules, bot)
  return (
    <div css={[botPanel, clickable, displayed && displayedPanel, target && targetPanel]} onClick={onClick}>
      <img src={violinImages[bot]} alt="" css={botAvatar} />
      <h2 css={botName}>{t('solo.stradivarius')}</h2>
      <div css={botMain}>
        <Counters counters={[{ image: Star, value: score }]} lineSize={1} />
      </div>
      <Counters
        counters={[
          { image: violinImages[bot], value: `${table.madeViolins(bot).length}/12` },
          { image: Note, value: `${activityLevel(rules, bot)}/4` },
          { image: Ducat, value: table.ducats(bot).length },
          { image: Study, value: table.studies(bot).length },
          { image: CardBack, value: rules.material(MaterialType.CharacterCard).location(LocationType.StradivariusContacts).player(bot).length },
          { image: lutherieImages[bot], value: table.reserve(bot).length }
        ]}
        lineSize={3}
      />
    </div>
  )
}

const botPanel = css`
  position: relative;
  color: black;
  background: rgba(0, 0, 0, 0.8) url(${PanelBackground});
  background-size: cover;
  border-radius: 3em 1.5em 1.5em 1.5em;
  box-shadow: 0 0 0.5em black, 0 0 0.5em black;
  display: flex;
  flex-direction: column;
  gap: 0.4em;
  padding: 0.5em;
`

const botAvatar = css`
  position: absolute;
  top: 0;
  left: 0;
  height: 6em;
  width: 6em;
  object-fit: contain;
  border-radius: 100%;
  background: #f3e6cc;
`

const botName = css`
  align-self: end;
  margin: 0;
  font-size: 2.4em;
  color: white;
  background-color: rgba(0, 0, 0, 0.7);
  padding: 0.1em 0.3em;
  border-radius: 0.4em;
`

const botMain = css`
  align-self: flex-end;
  min-height: 3.4em;
`

const clickable = css`
  cursor: pointer;
`

const displayedPanel = css`
  outline: 0.3em solid #f3cd4a;
  outline-offset: 0.2em;
`

const targetPulse = keyframes`
  from {
    outline-color: rgba(255, 216, 74, 0.15);
  }
  to {
    outline-color: #ffd84a;
  }
`

const targetPanel = css`
  outline: 0.6em solid #ffd84a;
  animation: ${targetPulse} 0.8s ease-in-out infinite alternate;
`

/** A tab behind the panel: only its bottom, with the eye, sticks out. */
const eye = css`
  position: absolute;
  z-index: -1;
  right: 1em;
  top: calc(100% - 1.5em);
  width: 3em;
  padding: 1.6em 0 0.2em;
  font-size: 1.6em;
  line-height: 1;
  color: ${ink};
  background: ${parchment};
  border: none;
  border-radius: 0 0 0.6em 0.6em;
  box-shadow: 0 0 0.3em black;
  cursor: pointer;
  &:hover {
    padding-bottom: 0.4em;
  }
`
