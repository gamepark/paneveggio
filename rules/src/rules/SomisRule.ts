import { isMoveItemType, ItemMove, MaterialMove, MoveItem } from '@gamepark/rules-api'
import { GameMaterial } from '../logic/Table'
import { LocationType } from '../material/LocationType'
import { MaterialType } from '../material/MaterialType'
import { PlayerColor } from '../PlayerColor'
import { Move, TaskRule } from './TaskRule'

/** Is it a partner card taken back into hand (Conservation, Somis n°10)? To read before the move, while it is a partner. */
export const isTakeBack = (game: GameMaterial, move: MaterialMove<PlayerColor, MaterialType, LocationType>): move is MoveItem<PlayerColor, MaterialType, LocationType> => {
  if (!isMoveItemType(MaterialType.CharacterCard)(move) || move.location.type !== LocationType.PlayerHand) return false
  const from = game.material(MaterialType.CharacterCard).getItem(move.itemIndex).location.type
  return from === LocationType.PartnerMusicians || from === LocationType.PartnerApprentices
}

/**
 * Somis n°10 (RULES p. 20): "Ciblez un de vos musiciens Partenaires et suivez les règles habituelles de Conservation :
 * les jetons Violon en patrimoine, les jetons Lutherie des joueurs rendus à leurs propriétaires (pour ducats ou
 * études). S'il existe des violons adverses sur ce musicien, ils sont rendus à leur propriétaire qui les passe aussi en
 * Patrimoine. Reprenez en main la carte Musicien ciblée."
 * The Lutherie tokens of the player wait in their returned tokens: they are spread at the start of their next turn (D2).
 */
export class SomisRule extends TaskRule {
  getChoices(): Move[] {
    return this.table.partnerMusicians(this.player).moveItems({ type: LocationType.PlayerHand, player: this.player })
  }

  beforeItemMove(move: ItemMove<PlayerColor, MaterialType, LocationType>): Move[] {
    return isTakeBack(this, move) ? this.heritageMoves(move.itemIndex) : []
  }

  afterItemMove(move: ItemMove<PlayerColor, MaterialType, LocationType>): Move[] {
    if (!isMoveItemType(MaterialType.CharacterCard)(move) || move.location.type !== LocationType.PlayerHand) return []
    return this.next()
  }
}
