import { isMoveItemType, ItemMove, Material } from '@gamepark/rules-api'
import { LocationType } from '../material/LocationType'
import { MaterialType } from '../material/MaterialType'
import { PlayerColor } from '../PlayerColor'
import { Move, TaskRule } from './TaskRule'

/** Age a wood: a token of the reserve on top of it. */
export const ageMoves = (rule: TaskRule, woods: Material): Move[] => {
  const token = rule.table.reserve(rule.player).limit(1)
  if (!token.length) return []
  return woods.getIndexes().map((wood) => token.moveItem({ type: LocationType.OnViolin, parent: wood }))
}

/** "Vieillir: ajouter 1 jeton Lutherie sur 1 bois en stock pour une qualité maximale de 4" (RULES p. 19). */
export class AgeRule extends TaskRule {
  get autoSingle() {
    return true
  }

  getChoices(): Move[] {
    return ageMoves(this, this.table.woodsToAge(this.player))
  }

  afterItemMove(move: ItemMove<PlayerColor, MaterialType, LocationType>): Move[] {
    return isMoveItemType(MaterialType.LutherieToken)(move) ? this.next() : []
  }
}
