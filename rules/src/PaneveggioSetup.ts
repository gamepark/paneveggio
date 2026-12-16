import { MaterialGameSetup } from '@gamepark/rules-api'
import { range, sample, shuffle } from 'es-toolkit'
import { firstGameMasterMoves, startingDeckMoves } from './logic/StartingDecks'
import { actions } from './material/Action'
import { characterCards, startingMusicians } from './material/CharacterCard'
import { LocationType } from './material/LocationType'
import { MaterialType } from './material/MaterialType'
import { Memory } from './material/Memory'
import { firstGameMasterMusicians, startingDeckCards, startingDecks } from './material/StartingDeck'
import { stradivarius } from './logic/Solo'
import { PaneveggioOptions, SetupMode, SoloLevel } from './PaneveggioOptions'
import { PaneveggioRules } from './PaneveggioRules'
import { PlayerColor } from './PlayerColor'
import { RuleId } from './rules/RuleId'
import { task } from './rules/Task'

/** RULES p. 3 and decision H1: per player. */
export const VIOLIN_TOKENS = 12
export const LUTHERIE_TOKENS = 14
/** RULES p. 5: Mulligan 10 cards, Draft 8 cards. */
export const MULLIGAN_DEAL = 10
export const DRAFT_DEAL = 8

/**
 * This class creates a new Game based on the game options (RULES p. 5 and 6, decision D1 on BGA).
 */
export class PaneveggioSetup extends MaterialGameSetup<PlayerColor, MaterialType, LocationType, PaneveggioOptions, RuleId> {
  Rules = PaneveggioRules

  setupMaterial(options: PaneveggioOptions) {
    for (const player of this.players) this.setupTokens(player)
    const bot = stradivarius(this.game)
    const level = options.level ?? SoloLevel.Pianissimo
    if (bot !== undefined) this.setupStradivarius(bot)
    // "Stradivarius joue en premier. Il prend donc la carte Premier Joueur", except at the Fortissimo (RULES p. 21, 24).
    const first = bot !== undefined && level !== SoloLevel.Fortissimo ? bot : this.players[0]
    this.material(MaterialType.FirstPlayerCard).createItem({ location: { type: LocationType.FirstPlayer, player: first } })
    const mode = options.setup ?? SetupMode.RandomStartingDecks
    if (mode === SetupMode.RandomStartingDecks) {
      this.setupDeck(characterCards)
      this.setupRandomDecks()
      return
    }
    if (mode === SetupMode.ChooseStartingDeck) {
      this.setupStartingPiles()
      return
    }
    // "Placez, à proximité du plateau Maître Luthier, les 5 musiciens de départ" (RULES p. 5)
    this.material(MaterialType.CharacterCard).createItems(startingMusicians.map((id) => ({ id, location: { type: LocationType.StartingMusicians } })))
    this.setupDeck(characterCards.filter((id) => !startingMusicians.includes(id)))
    const deck = this.material(MaterialType.CharacterCard).location(LocationType.Deck).deck()
    for (const player of this.players) {
      if (mode === SetupMode.Mulligan) deck.deal({ type: LocationType.PlayerHand, player }, MULLIGAN_DEAL)
      else deck.deal({ type: LocationType.DraftPacket, player }, DRAFT_DEAL)
    }
  }

  /** "Chacun commence avec 1 jeton Lutherie dans sa zone Ducats" (RULES p. 5); every other token in reserve. */
  setupTokens(player: PlayerColor) {
    this.material(MaterialType.ViolinToken).createItems(range(VIOLIN_TOKENS).map(() => ({ id: player, location: { type: LocationType.Reserve, player } })))
    this.material(MaterialType.LutherieToken).createItem({ id: player, location: { type: LocationType.Ducats, player } })
    this.material(MaterialType.LutherieToken).createItems(range(LUTHERIE_TOKENS - 1).map(() => ({ id: player, location: { type: LocationType.Reserve, player } })))
  }

  /**
   * Solo (RULES p. 21): "Donnez-lui le plateau du niveau de difficulté que vous souhaitez jouer, les jetons Lutherie et
   * Violon d'une couleur. Placez 1 jeton Note au niveau d'activité 1 de son plateau personnel." All his tokens are in
   * his reserve (BGA). His cards come at the end of the setup of the player (SetupStradivarius).
   */
  setupStradivarius(bot: PlayerColor) {
    this.material(MaterialType.ViolinToken).createItems(range(VIOLIN_TOKENS).map(() => ({ id: bot, location: { type: LocationType.Reserve, player: bot } })))
    this.material(MaterialType.LutherieToken).createItems(range(LUTHERIE_TOKENS).map(() => ({ id: bot, location: { type: LocationType.Reserve, player: bot } })))
    this.material(MaterialType.NoteToken).createItem({ location: { type: LocationType.ActivityTrack, player: bot, x: 1 } })
  }

  /** "Les cartes Personnage sont mélangées puis placées faces cachées pour former une pioche centrale" (RULES p. 6) */
  setupDeck(cards: number[]) {
    this.material(MaterialType.CharacterCard).createItems(cards.map((id) => ({ id, location: { type: LocationType.Deck } })))
    this.material(MaterialType.CharacterCard).location(LocationType.Deck).shuffle()
  }

  /** [H19] each player gets a different starting deck drawn at random; the Master Luthier board of a first game. */
  setupRandomDecks() {
    const decks = shuffle(actions)
    this.players.forEach((player, index) => startingDeckMoves(this, player, startingDecks[decks[index]]))
    firstGameMasterMoves(this, startingDecks[sample(decks.slice(this.players.length))].musician)
  }

  /**
   * Setup "Players choose" [H19]: the 5 starting decks are laid out in piles, each one under its starting card, and the
   * Master Luthier board of a first game gets its musicians of Prestige 2, 3 and 4 (RULES p. 6). The musician of the
   * slot 1 comes from the starting decks nobody chose (ChooseStartingDeckRule).
   */
  setupStartingPiles() {
    const piles = actions.flatMap((action) => startingDeckCards(startingDecks[action]))
    const master = Object.values(firstGameMasterMusicians)
    this.setupDeck(characterCards.filter((id) => !piles.includes(id) && !master.includes(id)))
    for (const [slot, id] of Object.entries(firstGameMasterMusicians)) {
      this.material(MaterialType.CharacterCard).createItem({ id, location: { type: LocationType.MasterMusician, id: Number(slot) } })
    }
    for (const action of actions) {
      const location = { type: LocationType.StartingCards, id: action }
      this.material(MaterialType.CharacterCard).createItems(startingDeckCards(startingDecks[action]).map((id) => ({ id, location })))
      this.material(MaterialType.StartingCard).createItem({ id: action, location })
    }
  }

  /** "Le premier joueur est désigné au hasard": on Game Park, the seats are random, so the first seat starts. */
  start(options: PaneveggioOptions) {
    const mode = options.setup ?? SetupMode.RandomStartingDecks
    if (mode === SetupMode.Mulligan) return this.startSimultaneousRule(RuleId.Mulligan)
    if (mode === SetupMode.Draft) return this.startSimultaneousRule(RuleId.Draft)
    if (mode === SetupMode.ChooseStartingDeck) {
      // [H19] counterclockwise from the last player: the first player chooses last.
      return this.startPlayerTurn(RuleId.ChooseStartingDeck, this.players[this.players.length - 1])
    }
    const bot = stradivarius(this.game)
    if (bot !== undefined) return this.startPlayerTurn(RuleId.SetupStradivarius, bot)
    const first = this.players[0]
    // No token was given back yet: the turn starts with the sheet music (see isIdle in TaskRule).
    this.memorize(Memory.Tasks, [task(RuleId.SheetMusic, first, {}, true)])
    this.startPlayerTurn(RuleId.SheetMusic, first)
  }
}
