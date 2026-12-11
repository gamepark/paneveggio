import { css } from '@emotion/react'
import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { LocationDescription, Locator } from '@gamepark/react-game'
import { Location } from '@gamepark/rules-api'
import { bandPosition } from '../locators/MasterBoardLayout'
import { playerBoard } from '../locators/PlayerAreaLocators'
import { masterHeight, masterWidth } from '../locators/TableLayout'
import { isArea, markArea } from './TutorialMark'
import { TutorialMarkContent } from './TutorialMarkContent'

const notClickable = css`
  pointer-events: none;
`

const outlined = css`
  border: 0.08em solid #f2b705;
  border-radius: 0.3em;
  box-shadow: 0 0 0.4em #f2b705;
`

/**
 * The marks of the tutorial on a player board (see TutorialMark). They are drawn only when a step of the tutorial focuses
 * them: the focus then lights them in the darkened board. They catch no click.
 */
class TutorialMarkDescription extends LocationDescription<PlayerColor, MaterialType, LocationType> {
  content = TutorialMarkContent

  getLocationSize(location: Location<PlayerColor, LocationType>) {
    const { width, height } = markArea(location)
    return { width, height }
  }

  getExtraCss(location: Location<PlayerColor, LocationType>) {
    return isArea(location.id) ? [notClickable, outlined] : notClickable
  }
}

export class TutorialMarkLocator extends Locator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.PlayerBoard
  getParentItem = playerBoard
  locationDescription = new TutorialMarkDescription()

  getPositionOnParent(location: Location<PlayerColor, LocationType>) {
    const { x, y } = markArea(location)
    return { x, y }
  }
}

/**
 * The help area of the board of the Master Luthier, outlined in gold by the tutorial: the left part of the brown band,
 * from its left edge to the study icon (MasterBoardContent), without the end of game penalty on the right.
 */
const helpArea = { x: 27, y: bandPosition.y, width: masterWidth * 0.54, height: masterHeight * 0.24 }

class TutorialMasterMarkDescription extends LocationDescription<PlayerColor, MaterialType, LocationType> {
  width = helpArea.width
  height = helpArea.height
  extraCss = [notClickable, outlined]
}

/** The marks of the tutorial on the board of the Master Luthier: only its help area */
export class TutorialMasterMarkLocator extends Locator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.MasterBoard
  positionOnParent = { x: helpArea.x, y: helpArea.y }
  locationDescription = new TutorialMasterMarkDescription()
}
