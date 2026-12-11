import { ItemMove } from '@gamepark/rules-api'
import { LocationType } from '../material/LocationType'
import { MaterialType } from '../material/MaterialType'
import { PlayerColor } from '../PlayerColor'
import { isTakeBack } from './SomisRule'
import { Move, TaskRule } from './TaskRule'

/**
 * Conservation sequence, after the Heritage (RULES p. 16 and 17): the player may train one or several apprentices and
 * place one or several musicians from their hand, respecting their prerequisites, or take partner cards back into hand
 * ("vous renonceriez alors à leurs PP en fin de partie"), then ends the sequence (pass).
 * Taking back a musician: "S'il devait y avoir des violons adverses sur la carte Musicien reprise en main, ils seraient
 * remis à leurs propriétaires qui les placeraient en zone Patrimoine. Les jetons Lutherie éventuellement placés dessus
 * seraient également rendus pour devenir Ducats ou Études."
 * The step always waits for the player, even with nothing to place nor to take back: ending it ends the turn, without
 * any other confirmation (review of Romain, 10/12/2026), and the player can undo until then.
 */
export class ConservationRule extends TaskRule {
  getChoices(): Move[] {
    const player = this.player
    const place = this.placeCards(this.table.hand(player).filter<number>((card) => this.canPlace(card.id)))
    const takeBack = [...this.table.partnerApprentices(player).moveItems({ type: LocationType.PlayerHand, player }), ...this.table.partnerMusicians(player).moveItems({ type: LocationType.PlayerHand, player })]
    return [...place, ...takeBack]
  }

  onRuleStart(): Move[] {
    return []
  }

  beforeItemMove(move: ItemMove<PlayerColor, MaterialType, LocationType>): Move[] {
    return isTakeBack(this, move) ? this.heritageMoves(move.itemIndex) : []
  }
}
