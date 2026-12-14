import { css } from '@emotion/react'
import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { pointerWithin } from '@dnd-kit/core'
import { DevToolsHub, GameTable, GameTableNavigation, useRules } from '@gamepark/react-game'
import { MaterialRules } from '@gamepark/rules-api'
import { tableBoundaries } from './locators/TableLayout'
import { gold, ink, parchment, wood, woodDark } from './theme'
import { PlayerPanels } from './panels/PlayerPanels'

export function GameDisplay() {
  const rules = useRules<MaterialRules<PlayerColor, MaterialType, LocationType>>()
  if (!rules) return null
  const margin = { top: 7, left: 30, right: 0, bottom: 0 }
  return (
    <>
      <GameTable {...tableBoundaries} margin={margin} collisionAlgorithm={pointerWithin} css={process.env.NODE_ENV === 'development' && tableBorder}>
        <GameTableNavigation css={navigation} />
        <PlayerPanels />
        {process.env.NODE_ENV === 'development' && <DevToolsHub fabBottom="calc(5em)" />}
      </GameTable>
    </>
  )
}

/**
 * The zoom buttons, at the bottom right of the screen: parchment discs in a wooden frame, as the
 * dialogs. The selector is doubled to win over the style of the framework.
 */
const navigation = css`
  && {
    top: auto;
    left: auto;
    bottom: 1em;
    right: 1em;
    gap: 0.8em;
  }
  && button {
    color: ${ink};
    background: ${parchment};
    border: 0.08em solid ${wood};
    box-shadow:
      0 0 0 0.04em ${gold},
      0 0.08em 0.2em ${woodDark};
    filter: none;
    &:disabled {
      color: #85735c;
      border-color: #85735c;
      background: #d9c293;
    }
    &:not(:disabled):active {
      background: #e6d3ad;
    }
  }
`

const tableBorder = css`
  border: 1px solid white;
`
