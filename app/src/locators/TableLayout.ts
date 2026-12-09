import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { soloLevel, stradivarius } from '@gamepark/paneveggio/logic/Solo'
import { MaterialItem, MaterialRules, XYCoordinates } from '@gamepark/rules-api'

/**
 * The whole table, in centimetres, at the scale of the real components. One player area is displayed at a time (Game Park
 * review, 04/12/2026: everything has to be readable on a phone): the area of the player who looks at the table, or the one
 * they chose by clicking a panel.
 * - its board is centred on the origin, the hand fanned out over the printed help at the bottom of the board;
 * - the Master Luthier board is above its partner musicians, the draw pile at the end of the row of its apprentices.
 * Nothing is ever rotated: everyone reads the table the same way.
 */

type Rules = MaterialRules<PlayerColor, MaterialType, LocationType>

export const cardWidth = 5.7
export const cardHeight = 8.7
export const cardRadius = 0.3
export const boardWidth = 29
export const boardHeight = 21
/** The top band of the board, above the sheet music (cm from the centre of the board). */
export const topBandY = -boardHeight / 2 + 1.05
/**
 * The Master Luthier board is drawn larger than the real one (25 cm), so that its 4 musicians, 21.45 % of its width
 * apart, do not overlap: 28.5 cm leaves the usual 0.4 cm between two cards (Ludo: "il faudrait les espacer", 19/11/2026).
 */
export const masterWidth = 28.5
/** Positions measured in cm on the 25 cm board are multiplied by this. */
export const masterScale = masterWidth / 25
export const masterHeight = (masterWidth * 1407) / 2500
/** Tokens are 1.3 cm discs (the cut-outs of the sheet music and the slots of the cards). */
export const tokenDiameter = 1.3
/** The token images have a shadow margin: the disc is 150 px in a 204 px image. */
export const tokenImageSize = (tokenDiameter * 204) / 150
/**
 * A violin on a musician is a little smaller than its slot (as on BGA, 20 % of the width of the card): on a musician with
 * 5 slots, the violins would touch and hide their tokens (Ludo, 20/11/2026).
 */
export const violinOnMusicianScale = 0.8
/**
 * The slots of a musician are on the right edge of the card, the last one centred at 88.65 % of its height, then every
 * 17.56 % upwards (BGA measures, Game.slotTop).
 */
export const slotX = 84.6
export const getSlotY = (slot: number, total: number) => 88.65 - (total - 1 - slot) * 17.56

/** A wood or a violin is a pile: each Lutherie token is this much above the one under it, so that its colour shows. */
export const tokenPileStep = 0.18
/** The slot id of the panel of the violins of a musician, shown next to it under the pointer (StacksPanel). */
export const stacksPanelSlot = -1
/**
 * The same panel on the left of the musician: a musician in the right half of the table shows it there, as on its right
 * it would go under the player panels (Ludo, 23/11/2026).
 */
export const stacksPanelLeftSlot = -2
export const isStacksPanelSlot = (id: unknown) => id === stacksPanelSlot || id === stacksPanelLeftSlot
/** Class of that panel: the card shows it while it is under the pointer (CharacterCardDescription.getItemExtraCss). */
export const stacksPanelClass = 'violin-stacks-panel'

/** Space between two areas of the table. */
const gap = 0.5
/** Space between two cards side by side. */
const cardGap = 0.4
export const cardPitch = cardWidth + cardGap
const margin = 0.2

// ------------------------------------------------------------------ inside a player area: cm from the centre of the board, full size

/** Contacts: the 4 piles above the board, each one centred on a tab of its top edge (BGA measures, % of the board width). */
const contactTabs = [13.7, 37.7, 62, 86.3]
export const contactX = (pile: number) => boardWidth * (contactTabs[pile - 1] / 100 - 0.5)
export const contactsY = -boardHeight / 2 - 0.3 - cardHeight / 2
/** The owner sees the banner of each card under the top one, like on BGA (decision D8). */
export const contactStep = 1.3

/** The first player card and the cards discarded during the turn, in a column on the left of the board. */
export const leftColumnX = -boardWidth / 2 - gap - cardWidth / 2

/**
 * Partner musicians on the right of the board, apprentices under them: each row in front of its label printed on the
 * right edge of the board, "Musiciens Partenaires" on the top half, "Apprentis Partenaires" on the bottom half.
 */
export const partnersX = boardWidth / 2 + gap + cardWidth / 2
/** Measured on the board: the centres of the two printed labels (Ludo: "encore descendre", 19/11/2026). */
export const musiciansY = -4.2
export const apprenticesY = 5.9

/**
 * The hand, fanned out over the printed help at the bottom of the board, too small to be read there (a click on the board
 * shows it large). The help starts at 67.5 % of the height of the board.
 */
export const handY = 8.65
export const handRadius = 100
/** The fan stays within the width of the board. */
export const handMaxAngle = 13
/** The lowest point of the fan: the corner of its outermost cards. */
const handBottom = handY + cardHeight / 2 + 1

/** The reserve of tokens, on the left of the hand. */
export const reserveY = 11.4
/** The cards discarded during the turn stay above the reserve. */
export const turnDiscardMaxGap = 4.5

/** The row of Contacts of Stradivarius and the packet of the draft, within the width of the board. */
export const rowX = -boardWidth / 2 + cardWidth / 2

const deepestContacts = (rules: Rules, player: PlayerColor) =>
  Math.max(1, ...[1, 2, 3, 4].map((pile) => rules.material(MaterialType.CharacterCard).location(LocationType.Contacts).player(player).locationId(pile).length))

// ------------------------------------------------------------------ players

/** The areas on the table: the players, and in solo Stradivarius after them, among the other players. */
export const tablePlayers = (rules: Rules): PlayerColor[] => {
  const bot = stradivarius(rules.game)
  return bot === undefined ? rules.players : [...rules.players, bot]
}

/**
 * The static board of an area (PlayerBoardDescription.getStaticItems): the board of Stradivarius is the one of his level,
 * its id (RULES p. 21).
 */
export const playerBoardItem = (rules: Rules, player: PlayerColor): MaterialItem<PlayerColor, LocationType> =>
  player === stradivarius(rules.game)
    ? { id: soloLevel(rules), location: { type: LocationType.PlayerBoard, player } }
    : { location: { type: LocationType.PlayerBoard, player } }

/**
 * The player whose area is displayed large: the one whose panel or board was clicked last, which the framework keeps
 * in `game.view` (a local move, never sent to the server), or else the player who looks at the table, or else the
 * first player for a spectator (as in Greylune).
 */
export const getDisplayedPlayer = (rules: Rules, viewer?: PlayerColor): PlayerColor =>
  (rules.game.view as PlayerColor | undefined) ?? viewer ?? rules.players[0]

// ------------------------------------------------------------------ shared area

/** The Master Luthier board, just above the partner musicians of the viewer (option 1 of Ludo, 20/11/2026: the table is shorter). */
export const masterBoardCenter: XYCoordinates = {
  x: partnersX - cardWidth / 2 + masterWidth / 2,
  y: musiciansY - cardHeight / 2 - gap - masterHeight / 2
}
const masterTop = masterBoardCenter.y - masterHeight / 2
const masterRight = masterBoardCenter.x + masterWidth / 2

/** The draw pile, under the right edge of the Master Luthier board, at the end of the row of the apprentices. */
export const deckCenter: XYCoordinates = { x: masterRight - cardWidth / 2, y: apprenticesY }

/** The musicians stay under the Master Luthier board, the apprentices on the left of the draw pile. */
export const musiciansMaxGap = masterRight - cardWidth / 2 - partnersX
export const apprenticesMaxGap = deckCenter.x - cardPitch - partnersX

// ------------------------------------------------------------------ the table

/** The table is exactly as large as what lies on it: only deep piles of Contacts, in steps for their owner, can make it grow. */
export const tableBoundaries = (rules: Rules, viewer?: PlayerColor) => {
  const displayed = getDisplayedPlayer(rules, viewer)
  const depth = displayed === viewer ? deepestContacts(rules, displayed) - 1 : 0
  return {
    xMin: leftColumnX - cardWidth / 2 - margin,
    xMax: masterRight + margin,
    yMin: Math.min(masterTop, contactsY - cardHeight / 2 - depth * contactStep) - margin,
    yMax: handBottom + margin
  }
}

/**
 * Where the panel of a player is, beyond the right edge of the table: the panels are drawn over the screen
 * (PlayerPanels), in a column from the player who looks at the table, 16 % of the height of the screen each.
 */
export const panelSpot = (rules: Rules, player: PlayerColor, viewer?: PlayerColor): XYCoordinates => {
  const players = tablePlayers(rules)
  const first = viewer === undefined ? 0 : Math.max(0, players.indexOf(viewer))
  const seat = (players.indexOf(player) - first + players.length) % players.length
  const { xMax, yMin, yMax } = tableBoundaries(rules, viewer)
  return { x: xMax + cardWidth, y: yMin + (yMax - yMin) * (0.1 + seat * 0.17) }
}
