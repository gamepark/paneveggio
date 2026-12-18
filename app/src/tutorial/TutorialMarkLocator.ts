import { css } from '@emotion/react'
import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { LocationDescription, Locator } from '@gamepark/react-game'
import { Location } from '@gamepark/rules-api'
import { bandPosition } from '../locators/MasterBoardLayout'
import { playerBoard } from '../locators/PlayerAreaLocators'
import { cardHeight, cardWidth, masterHeight, masterWidth } from '../locators/TableLayout'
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

/** What the tutorial outlines in gold on a character card (LocationType.TutorialCardMark, id) */
export enum CardMark {
  /** The affiliation icon, at the top left corner */
  Affiliation = 1,
  /** The Prestige of a musician, its notes on the staff at the top right corner */
  Prestige,
  /** The training conditions of an apprentice, the 3 notes on the staff under its affiliation icon */
  Conditions,
  /** The prerequisites of a musician, the column of numbers under its affiliation icon */
  Prerequisites
}

/**
 * The parts of a character card, measured on its images (570 × 870 px for 5.7 × 8.7 cm), in cm: their centre and size. The
 * box of the affiliation icon is about 78 × 72 px from the corner; the staff of the Prestige runs from 420 to 555 px, its notes
 * from 15 to 60 px high. The staff of the conditions of an apprentice runs from 10 to 170 px, from 100 to 205 px high. The prerequisites of a
 * musician run from 0 to 80 px, from 80 to 280 px high.
 */
const cardMarks: Record<CardMark, { x: number; y: number; width: number; height: number }> = {
  [CardMark.Affiliation]: { x: 0.39, y: 0.36, width: 0.9, height: 0.84 },
  [CardMark.Prestige]: { x: 4.87, y: 0.38, width: 1.6, height: 0.7 },
  [CardMark.Conditions]: { x: 0.9, y: 1.52, width: 1.6, height: 1.05 },
  [CardMark.Prerequisites]: { x: 0.4, y: 1.8, width: 0.8, height: 2 }
}

const cardMark = (location: Location) => cardMarks[(location.id as CardMark | undefined) ?? CardMark.Affiliation]

class TutorialCardMarkDescription extends LocationDescription<PlayerColor, MaterialType, LocationType> {
  extraCss = [notClickable, outlined]

  getLocationSize(location: Location) {
    const { width, height } = cardMark(location)
    return { width, height }
  }
}

/** The marks of the tutorial on a character card: its affiliation icon, its Prestige, its conditions or its prerequisites (id: CardMark) */
export class TutorialCardMarkLocator extends Locator<PlayerColor, MaterialType, LocationType> {
  parentItemType = MaterialType.CharacterCard
  locationDescription = new TutorialCardMarkDescription()

  getPositionOnParent(location: Location) {
    const { x, y } = cardMark(location)
    return { x: (x / cardWidth) * 100, y: (y / cardHeight) * 100 }
  }
}
