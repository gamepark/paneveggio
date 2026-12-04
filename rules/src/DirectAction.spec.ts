import { applyAutomaticMoves, isMoveItemType, MaterialGame, MaterialMove } from '@gamepark/rules-api'
import { describe, expect, it } from 'vitest'
import { Action } from './material/Action'
import { LocationType } from './material/LocationType'
import { MaterialType } from './material/MaterialType'
import { Memory } from './material/Memory'
import { PaneveggioRules } from './PaneveggioRules'
import { PaneveggioSetup } from './PaneveggioSetup'
import { PlayerColor } from './PlayerColor'
import { RuleId } from './rules/RuleId'
import { Task } from './rules/Task'

type Game = MaterialGame<PlayerColor, MaterialType, LocationType, RuleId>
type Move = MaterialMove<PlayerColor, MaterialType, LocationType, RuleId>

const me = PlayerColor.Blue
const opponent = PlayerColor.Red

/** A game where the player is about to play this action, with a violin and a wood. */
const playing = (action: Action, time: number) => {
  const game: Game = new PaneveggioSetup().setup({ players: [{ id: me }, { id: opponent }] })
  const musician = game.items[MaterialType.CharacterCard]!.findIndex((card) => card.id === 1)
  game.items[MaterialType.CharacterCard]![musician].location = { type: LocationType.PartnerMusicians, player: me, x: 0 }
  const violins = game.items[MaterialType.ViolinToken]!.filter((violin) => violin.id === me)
  violins[0].location = { type: LocationType.MusicianSlot, parent: musician, id: 0 }
  violins[1].location = { type: LocationType.WoodStock, player: me, x: 0 }
  const tasks: Task[] = [
    { rule: RuleId.PlayAction, player: me, action, time, beats: [0], used: [], resolved: false },
    { rule: RuleId.EndTurn, player: me, mandatory: true }
  ]
  game.memory = { ...game.memory, [Memory.Tasks]: tasks }
  game.rule = { id: RuleId.PlayAction, player: me }
  return new PaneveggioRules(game)
}

const play = (rules: PaneveggioRules, predicate: (move: Move) => boolean) => {
  const move = (rules.getLegalMoves(me) as Move[]).find(predicate)
  expect(move).toBeDefined()
  applyAutomaticMoves(rules, [move!], () => {}, { player: me })
}
const tasks = (rules: PaneveggioRules) => rules.remind<Task[]>(Memory.Tasks)

describe('An action played directly', () => {
  it('restores a first violin, then the others', () => {
    const rules = playing(Action.Restoration, 2)
    play(rules, (move) => isMoveItemType(MaterialType.LutherieToken)(move) && move.location.type === LocationType.OnViolin)
    expect(rules.game.rule?.id).toBe(RuleId.Restoration)
    expect(tasks(rules)[0]).toMatchObject({ rule: RuleId.Restoration, count: 1 })
  })

  it('draws a first card, then the others', () => {
    const rules = playing(Action.Relation, 2)
    play(rules, (move) => isMoveItemType(MaterialType.CharacterCard)(move) && move.location.type === LocationType.PlayerHand)
    expect(rules.game.rule?.id).toBe(RuleId.Draw)
    expect(tasks(rules).map((task) => task.rule)).toEqual([RuleId.Draw, RuleId.EndTurn])
  })

  it('crafts a violin once', () => {
    const rules = playing(Action.Crafting, 1)
    play(rules, (move) => isMoveItemType(MaterialType.ViolinToken)(move) && move.location.type === LocationType.MusicianSlot)
    expect(tasks(rules).some((task) => task.rule === RuleId.PlayAction || task.rule === RuleId.Crafting)).toBe(false)
    expect(rules.material(MaterialType.ViolinToken).id(me).location(LocationType.MusicianSlot).length).toBe(2)
  })
})
