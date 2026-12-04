import { css } from '@emotion/react'
import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { ItemMenuButton } from '@gamepark/react-game'
import { MaterialMove } from '@gamepark/rules-api'
import { useTranslation } from 'react-i18next'
import { cardHeight } from '../locators/TableLayout'

type Move = MaterialMove<PlayerColor, MaterialType, LocationType>

/**
 * The button of a card that has something to do now: discard it, play it, take it back… (review of Romain, 04/12/2026: "un
 * bouton Défausser sur chaque carte en main"). It keeps its place and its size when the card grows under the pointer, above
 * the enlarged card, so that it can always be clicked (Ludo, 04/12/2026). In a crowded hand, it is on the left part of the card,
 * the one that shows, and every other button is higher: they would overlap.
 */
export const CardButton = ({ move, action, crowded, raised }: { move: Move; action: string; crowded?: boolean; raised?: boolean }) => {
  const { t } = useTranslation()
  return (
    <ItemMenuButton move={move} x={crowded ? -1.8 / fontSize : 0} y={(cardHeight / 2 - (raised ? 1.7 : 0.5)) / fontSize} css={button}>
      {t(`card.action.${action}`)}
    </ItemMenuButton>
  )
}

/** The position of the button is in its own em. */
const fontSize = 0.7

/** The menu is the next element after its card: while the card is hovered, its button rises above it (hoverHeight, CardHover). */
const button = css`
  width: auto;
  height: auto;
  padding: 0.15em 0.5em;
  border: none;
  border-radius: 0.4em;
  background: #ffd84a;
  color: #3b2412;
  font-family: inherit;
  font-size: ${fontSize}em;
  font-weight: bold;
  white-space: nowrap;
  box-shadow: 0 0.05em 0.25em rgba(0, 0, 0, 0.8);
  &:hover {
    background: #ffe78c;
  }
  *:hover + * > & {
    translate: 0 0 15em;
  }
`
