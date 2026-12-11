import { CustomMoveType } from '../material/CustomMoveType'
import { LocationType } from '../material/LocationType'
import { HAND_LIMIT } from '../logic/Table'
import { Move, TaskRule } from './TaskRule'

/**
 * "La main d'un joueur est limitée à 10 cartes à la fin de son tour" (RULES p. 8).
 * [H5] (open question, BGA hypothesis): the player chooses the extra cards, which go to the discard of the turn; they
 * are spread over the Contacts at the end of the next Workshop.
 * Once the hand is down to 10 cards, the player validates (review of Romain, 10/12/2026), and can undo until then.
 */
export class HandLimitRule extends TaskRule {
  getChoices(): Move[] {
    const hand = this.table.hand(this.player)
    if (hand.length <= HAND_LIMIT) return []
    return hand.moveItems({ type: LocationType.TurnDiscard, player: this.player })
  }

  getPlayerMoves(): Move[] {
    if (this.getChoices().length) return super.getPlayerMoves()
    return [this.customMove(CustomMoveType.Pass), ...this.helpMoves()]
  }
}
