import { isMoveItemType, ItemMove } from '@gamepark/rules-api'
import { CustomMoveType } from '../material/CustomMoveType'
import { LocationType } from '../material/LocationType'
import { MaterialType } from '../material/MaterialType'
import { PlayerColor } from '../PlayerColor'
import { ageMoves } from './AgeRule'
import { RuleId } from './RuleId'
import { task } from './Task'
import { Move, TaskRule } from './TaskRule'

/**
 * "Procédez, pour finir votre tour, au vieillissement du bois en stock. Ajouter 1 jeton Lutherie sur vos piles de bois
 * en stock dans la limite de 4 jetons, jeton Violon compris" (RULES p. 14).
 * [H15] (Ludo, 12/11/2026): when the reserve is too small for all the woods, the player may first take back tokens of
 * their Ducats and Studies areas; if some are still missing, the player chooses the woods that age (each one once).
 * The step plays on its own unless there are woods to choose: the player then chooses them and validates (review of
 * Romain, 10/12/2026), and can undo until then.
 */
export class AgingRule extends TaskRule {
  onRuleStart(): Move[] {
    const woods = this.table.woodsToAge(this.player)
    if (!woods.length) return this.skip()
    const reserve = this.table.reserve(this.player).length
    const missing = woods.length - reserve
    if (missing > 0 && !this.task.reclaimOffered) {
      const resources = this.table.ducats(this.player).length + this.table.studies(this.player).length
      if (resources > 0) {
        this.updateTask({ reclaimOffered: true })
        return this.before(task(RuleId.ReclaimTokens, this.player, { count: Math.min(missing, resources), resourcesOnly: true }))
      }
    }
    if (missing <= 0) {
      // One token of the reserve on each wood: the bank hands out a different token each time.
      const bank = this.bank()
      return [...woods.getIndexes().flatMap((wood) => bank.stack(wood, this.table.quality(wood))), ...this.next()]
    }
    this.updateTask({ count: reserve, used: [] })
    return reserve ? [] : this.next()
  }

  getChoices(): Move[] {
    if (!this.task.count) return []
    return ageMoves(this, this.table.woodsToAge(this.player).filter((_, wood) => !this.task.used!.includes(wood)))
  }

  getPlayerMoves(): Move[] {
    if (this.getChoices().length) return super.getPlayerMoves()
    return [this.customMove(CustomMoveType.Pass), ...this.helpMoves()]
  }

  afterItemMove(move: ItemMove<PlayerColor, MaterialType, LocationType>): Move[] {
    if (!isMoveItemType(MaterialType.LutherieToken)(move) || this.task.count === undefined) return []
    this.updateTask({ count: this.task.count - 1, used: [...this.task.used!, move.location.parent!] })
    return []
  }
}
