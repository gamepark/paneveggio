import { applyAutomaticMoves, isCreateItemType, isMoveItemType, MaterialGame } from '@gamepark/rules-api'
import { describe, expect, it } from 'vitest'
import { LocationType } from './material/LocationType'
import { MaterialType } from './material/MaterialType'
import { PaneveggioOptions, SetupMode } from './PaneveggioOptions'
import { PaneveggioRules } from './PaneveggioRules'
import { PaneveggioSetup } from './PaneveggioSetup'
import { PlayerColor } from './PlayerColor'
import { RuleId } from './rules/RuleId'

type Game = MaterialGame<PlayerColor, MaterialType, LocationType, RuleId>

/** A Mulligan setup played with the first legal move of each player, until the Contacts and the sheet music are formed. */
const reachArrangeStart = (): Game => {
  const options: Partial<PaneveggioOptions> = { setup: SetupMode.Mulligan }
  const game: Game = new PaneveggioSetup().setup({ players: [{ id: PlayerColor.Blue }, { id: PlayerColor.Red }], ...options })
  while (game.rule?.id !== RuleId.ArrangeStart) {
    const rules = new PaneveggioRules(game)
    const player = game.rule!.player ?? game.rule!.players![0]
    applyAutomaticMoves(rules, [rules.getLegalMoves(player)[0]])
  }
  return game
}

describe('Contacts and sheet music of the setup Mulligan', () => {
  it('starts with the 7 notes of each player in their turn discard', () => {
    const rules = new PaneveggioRules(reachArrangeStart())
    for (const player of [PlayerColor.Blue, PlayerColor.Red]) {
      const notes = rules.material(MaterialType.NoteToken).player(player)
      expect(notes.location(LocationType.TurnDiscard).length).toBe(7)
      expect(notes.location(LocationType.SheetMusic).length).toBe(0)
    }
  })

  it('moves the notes from the turn discard onto the sheet music, then ends the turn of the player', () => {
    const game = reachArrangeStart()
    const player = PlayerColor.Blue
    for (let placed = 0; placed < 11; placed++) {
      const rules = new PaneveggioRules(game)
      const legal = rules.getLegalMoves(player)
      expect(legal.some(isCreateItemType(MaterialType.NoteToken))).toBe(false)
      applyAutomaticMoves(rules, [legal[0]])
    }
    const rules = new PaneveggioRules(game)
    expect(rules.material(MaterialType.NoteToken).player(player).location(LocationType.SheetMusic).length).toBe(7)
    expect(rules.material(MaterialType.NoteToken).player(player).location(LocationType.TurnDiscard).length).toBe(0)
    expect(rules.isTurnToPlay(player)).toBe(false)
  })

  it('still creates the notes on the sheet music in a game started before v1.0.1', () => {
    const game = reachArrangeStart()
    game.items[MaterialType.NoteToken] = []
    const player = PlayerColor.Blue
    for (let placed = 0; placed < 7; placed++) {
      const rules = new PaneveggioRules(game)
      const notes = rules.getLegalMoves(player).filter(isCreateItemType(MaterialType.NoteToken))
      expect(rules.getLegalMoves(player).some(isMoveItemType(MaterialType.NoteToken))).toBe(false)
      applyAutomaticMoves(rules, [notes[0]])
    }
    expect(new PaneveggioRules(game).material(MaterialType.NoteToken).player(player).location(LocationType.SheetMusic).length).toBe(7)
  })
})
