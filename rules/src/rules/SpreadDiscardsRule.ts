import { CustomMove, isCustomMoveType } from '@gamepark/rules-api'
import { moveTogether } from '../logic/Table'
import { CustomMoveType } from '../material/CustomMoveType'
import { LocationType } from '../material/LocationType'
import { PlayerColor } from '../PlayerColor'
import { Move, TaskRule } from './TaskRule'

const PILES = [1, 2, 3, 4]

/**
 * End of the Workshop (RULES p. 14), after the empty piles of Contacts are refilled (ApplyEffectRule):
 * - "Répartissez, à votre convenance, les cartes défaussées ce tour au-dessus des piles de votre zone de Contacts"
 *   ([H7] every card discarded since the last Workshop, [H5] the extra cards of the hand limit included);
 * - then the wear of all the violins of the player.
 * Once the cards are spread, the player validates (review of Romain, 10/12/2026): until then, the cards can be taken back
 * with an undo. Without any discarded card, the step plays on its own.
 */
export class SpreadDiscardsRule extends TaskRule {
  get discards() {
    return this.table.cards.location(LocationType.TurnDiscard).player(this.player)
  }

  onRuleStart(): Move[] {
    return this.discards.length ? [] : [...this.wear(), ...this.next()]
  }

  getChoices(): Move[] {
    const player = this.player
    return PILES.flatMap((pile) => this.discards.moveItems({ type: LocationType.Contacts, player, id: pile, x: 0 }))
  }

  getPlayerMoves(): Move[] {
    if (this.discards.length) return super.getPlayerMoves()
    return [this.customMove(CustomMoveType.Pass), ...this.helpMoves()]
  }

  onCustomMove(move: CustomMove): Move[] {
    if (isCustomMoveType(CustomMoveType.Pass)(move)) return [...this.wear(), ...this.next()]
    return super.onCustomMove(move)
  }

  /**
   * "Procédez à l'usure de tous vos violons" (RULES p. 14): the top Lutherie token of each violin of the player on a
   * musician is removed. Theirs goes back to their reserve; the one of an opponent goes back to its owner, who will make
   * it a ducat or a study (D2). A violin without any Lutherie token is broken: the Violin token goes back to the reserve.
   * The tokens that go to the same place move at once.
   */
  wear(): Move[] {
    const player = this.player
    const violins = this.table.violinsOnCards.id(player)
    return [
      ...moveTogether<PlayerColor>(this.table.topTokens(violins), (token) =>
        token.id === player ? { type: LocationType.Reserve, player } : { type: LocationType.ReturnedTokens, player: token.id }
      ),
      ...moveTogether(violins.filter((_, violin) => !this.table.tokensOn(violin).length), { type: LocationType.Reserve, player })
    ]
  }
}
