import { applyAutomaticMoves, isCustomMoveType, isMoveItemType, MaterialGame, MaterialMove } from '@gamepark/rules-api'
import { describe, expect, it } from 'vitest'
import { CustomMoveType } from './material/CustomMoveType'
import { LocationType } from './material/LocationType'
import { MaterialType } from './material/MaterialType'
import { Memory } from './material/Memory'
import { PaneveggioRules } from './PaneveggioRules'
import { PaneveggioSetup } from './PaneveggioSetup'
import { PlayerColor } from './PlayerColor'
import { RuleId } from './rules/RuleId'
import { effectTask, EffectType, Task } from './rules/Task'

type Game = MaterialGame<PlayerColor, MaterialType, LocationType, RuleId>
type Move = MaterialMove<PlayerColor, MaterialType, LocationType, RuleId>

const me = PlayerColor.Blue
const opponent = PlayerColor.Red

/** The end of a Workshop, after the last action: `hand` cards in hand, `discards` cards discarded during the turn. */
const endOfWorkshop = ({ hand = 5, discards = 0 } = {}) => {
  const game: Game = new PaneveggioSetup().setup({ players: [{ id: me }, { id: opponent }] })
  const cards = game.items[MaterialType.CharacterCard]!
  for (const card of cards) {
    if (card.location.player === me && card.location.type !== LocationType.Contacts) card.location = { type: LocationType.Deck }
  }
  const deck = cards.filter((card) => card.location.type === LocationType.Deck)
  deck.slice(0, hand).forEach((card, x) => (card.location = { type: LocationType.PlayerHand, player: me, x }))
  deck.slice(hand, hand + discards).forEach((card, x) => (card.location = { type: LocationType.TurnDiscard, player: me, x }))
  const tasks: Task[] = [
    { rule: RuleId.EndOfTurnEffect, player: me },
    effectTask(me, { type: EffectType.RefillContacts }),
    { rule: RuleId.SpreadDiscards, player: me, mandatory: true },
    { rule: RuleId.Aging, player: me, mandatory: true },
    { rule: RuleId.HandLimit, player: me, mandatory: true },
    { rule: RuleId.EndTurn, player: me, mandatory: true, confirmed: true }
  ]
  game.memory = { ...game.memory, [Memory.Tasks]: tasks }
  game.rule = { id: RuleId.EndOfTurnEffect, player: me }
  return new PaneveggioRules(game)
}

const isPass = (move: Move) => isCustomMoveType(CustomMoveType.Pass)(move)
const isCard = (move: Move) => isMoveItemType(MaterialType.CharacterCard)(move)
const moves = (rules: PaneveggioRules) => rules.getLegalMoves(me) as Move[]
const play = (rules: PaneveggioRules, predicate: (move: Move) => boolean) => {
  const move = moves(rules).find(predicate)
  expect(move).toBeDefined()
  applyAutomaticMoves(rules, [move!], () => {}, { player: me })
}

describe('The end of a Workshop', () => {
  it('waits for the player before the Contacts are refilled, then ends the turn on its own', () => {
    const rules = endOfWorkshop()
    expect(rules.game.rule).toMatchObject({ id: RuleId.EndOfTurnEffect, player: me })
    expect(moves(rules).some(isCard)).toBe(false)
    play(rules, isPass)
    expect(rules.game.rule?.player).toBe(opponent)
  })

  it('has the discarded cards spread, then validated', () => {
    const rules = endOfWorkshop({ discards: 2 })
    play(rules, isPass)
    expect(rules.game.rule?.id).toBe(RuleId.SpreadDiscards)
    expect(moves(rules).some(isPass)).toBe(false)
    play(rules, isCard)
    play(rules, isCard)
    expect(rules.game.rule?.id).toBe(RuleId.SpreadDiscards)
    expect(moves(rules).some(isCard)).toBe(false)
    play(rules, isPass)
    expect(rules.game.rule?.player).toBe(opponent)
  })

  it('has the hand brought down to 10 cards, then validated', () => {
    const rules = endOfWorkshop({ hand: 11 })
    play(rules, isPass)
    expect(rules.game.rule?.id).toBe(RuleId.HandLimit)
    expect(moves(rules).some(isPass)).toBe(false)
    play(rules, isCard)
    expect(rules.game.rule?.id).toBe(RuleId.HandLimit)
    expect(moves(rules).some(isCard)).toBe(false)
    play(rules, isPass)
    expect(rules.game.rule?.player).toBe(opponent)
  })
})
