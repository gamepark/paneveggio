import { endTurn } from './StartTurn'
import { Move, TaskRule } from './TaskRule'

export { VIOLINS_TO_END } from './StartTurn'

/**
 * The turn is over: the next player (see endTurn). It asks no confirmation (review of Romain, 10/12/2026): the player has
 * just validated the last step of the turn, the end of the Workshop or of the placements of the Conservation.
 */
export class EndTurnRule extends TaskRule {
  getChoices(): Move[] {
    return []
  }

  onRuleStart(): Move[] {
    return endTurn(this, this.player)
  }
}
