import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { MaterialContext } from '@gamepark/react-game'
import { Location } from '@gamepark/rules-api'
import { PlayerHandLocator } from '../locators/PlayerAreaLocators'
import { Tutorial } from './Tutorial'
import { handMovedSteps } from './TutorialMark'

let steps: object[] | undefined

/**
 * The hand of the player, moved during the steps of the tutorial that show the help printed at the bottom of the board,
 * which it covers the rest of the time (see handMovedSteps).
 */
export class TutorialHandLocator extends PlayerHandLocator {
  getCoordinates(location: Location<PlayerColor, LocationType>, context: Context) {
    const coordinates = super.getCoordinates(location, context)
    const { x = 0, y = 0 } = handMove(context)
    return x || y ? { ...coordinates, x: (coordinates.x ?? 0) + x, y: (coordinates.y ?? 0) + y } : coordinates
  }

  getPositionDependencies(location: Location<PlayerColor, LocationType>, context: Context) {
    const { x = 0, y = 0 } = handMove(context)
    return [super.getPositionDependencies(location, context), x, y]
  }
}

type Context = MaterialContext<PlayerColor, MaterialType, LocationType>

/** How far the hand moves during the current step, in cm (see handMovedSteps) */
function handMove(context: Context): { x?: number; y?: number } {
  const tutorial = context.rules.game.tutorial
  if (!tutorial) return {}
  steps ??= new Tutorial().steps
  const step = steps[tutorial.step]
  return (step && handMovedSteps.get(step)) ?? {}
}
