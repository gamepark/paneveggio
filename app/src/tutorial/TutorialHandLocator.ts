import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { MaterialContext } from '@gamepark/react-game'
import { Location } from '@gamepark/rules-api'
import { PlayerHandLocator } from '../locators/PlayerAreaLocators'
import { Tutorial } from './Tutorial'
import { handLoweredSteps } from './TutorialMark'

let steps: object[] | undefined

/**
 * The hand of the player, lowered during the steps of the tutorial that show the help printed at the bottom of the board,
 * which it covers the rest of the time (see handLoweredSteps).
 */
export class TutorialHandLocator extends PlayerHandLocator {
  getCoordinates(location: Location<PlayerColor, LocationType>, context: Context) {
    const coordinates = super.getCoordinates(location, context)
    const drop = handDrop(context)
    return drop ? { ...coordinates, y: (coordinates.y ?? 0) + drop } : coordinates
  }

  getPositionDependencies(location: Location<PlayerColor, LocationType>, context: Context) {
    return [super.getPositionDependencies(location, context), handDrop(context)]
  }
}

type Context = MaterialContext<PlayerColor, MaterialType, LocationType>

/** How much lower the hand goes during the current step, in cm (see handLoweredSteps) */
function handDrop(context: Context) {
  const tutorial = context.rules.game.tutorial
  if (!tutorial) return 0
  steps ??= new Tutorial().steps
  const step = steps[tutorial.step]
  return (step && handLoweredSteps.get(step)) ?? 0
}
