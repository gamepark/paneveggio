import { CustomMove, isCustomMoveType } from '@gamepark/rules-api'
import { CustomMoveType } from '../material/CustomMoveType'
import { effectTask, EffectType } from './Task'
import { Move, TaskRule } from './TaskRule'

/**
 * After the sheet music (RULES p. 14): "Activez l'effet de fin de tour d'un seul musicien qui possède l'un de vos jetons
 * Violon" — on a partner of any player or on the Master Luthier board.
 * The step always waits for the player, even without any effect to activate, and once the effect is applied (review of
 * Romain, 10/12/2026): the cards drawn right after it to refill the Contacts cannot be undone, so the player validates
 * first, and can still undo the last action until then.
 */
export class EndOfTurnEffectRule extends TaskRule {
  getChoices(): Move[] {
    if (this.task.resolved) return []
    return this.table
      .endOfTurnMusicians(this.player)
      .getIndexes()
      .map((card) => this.customMove(CustomMoveType.ChooseCard, card))
  }

  onRuleStart(): Move[] {
    return []
  }

  onCustomMove(move: CustomMove): Move[] {
    if (isCustomMoveType(CustomMoveType.ChooseCard)(move)) {
      const card = move.data as number
      this.updateTask({ resolved: true })
      return this.before(effectTask(this.player, { type: EffectType.EndOfTurnEffect, card, context: card }))
    }
    return super.onCustomMove(move)
  }
}
