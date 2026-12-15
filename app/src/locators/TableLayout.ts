import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { RuleId } from '@gamepark/paneveggio/rules/RuleId'
import { soloLevel, stradivarius } from '@gamepark/paneveggio/logic/Solo'
import { MaterialItem, MaterialRules, XYCoordinates } from '@gamepark/rules-api'

/**
 * The whole table, in centimetres, at the scale of the real components. One player area is displayed at a time (Game Park
 * review, 04/12/2026: everything has to be readable on a phone): the area of the player who looks at the table, or the one
 * they chose by clicking a panel.
 * - its board is centred on the origin, the hand fanned out over the printed help at the bottom of the board;
 * - the Master Luthier board is above its partner musicians, the draw pile at the top of the column on the left of the board.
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
/** The places of the tokens are 1.3 cm discs (the cut-outs of the sheet music and the slots of the cards). */
export const tokenDiameter = 1.3
/** The Studies area of a player board, in % of the board. */
export const studiesPosition = { x: 72.5, y: 59.7 }
/**
 * The tokens are cylinders as wide as a violin slot of a card (1.35 cm) and 6 mm thick, seen from
 * above with a slight tilt (review of Romain, 10/12/2026). Their image, at 100 px per cm with its shadow margin, is
 * 183 × 195 px (scripts/prepare-tokens.mjs).
 */
export const cylinderImageWidth = 1.83
export const cylinderImageHeight = 1.95
/**
 * The slots of a musician are on the right edge of the card, the last one centred at 88.65 % of its height, then every
 * 17.56 % upwards (BGA measures, Game.slotTop).
 */
export const slotX = 84.6
export const getSlotY = (slot: number, total: number) => 88.65 - (total - 1 - slot) * 17.56

/**
 * A wood or a violin is a pile: each Lutherie token is this much above the one under it, the thickness of a cylinder as
 * its image shows it (30 px), so that it lies on the one under it.
 */
export const tokenPileStep = 0.3
/** The slot id of the panel of the violins of a musician, shown next to it under the pointer (StacksPanel). */
export const stacksPanelSlot = -1
/**
 * The same panel on the left of the musician: a musician in the right half of the table shows it there, as on its right
 * it would go out of the screen.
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
/** The table is cut by this much at the top and at the bottom: what lies there has room to spare (review of Romain, 10/12/2026). */
const yTrim = 0.5

// ------------------------------------------------------------------ inside a player area: cm from the centre of the board, full size

/**
 * The notches printed on the edges of the board, where the cards next to it go: one on the left for the discard of the
 * turn, 4 at the top for the Contacts, two on the right for the partner musicians and apprentices. Each is a frame 0.5 cm
 * deep (measured on the image), and the card overlaps it (review of Romain, 10/12/2026).
 */
const notchDepth = 0.5

/** Contacts: the 4 piles above the board, each one centred on its notch of the top edge, every 7 cm (measured on the image). */
export const contactX = (pile: number) => (pile - 2.5) * 7
export const contactsY = -boardHeight / 2 + notchDepth - cardHeight / 2
/** The owner sees the banner of each card under the top one, like on BGA (decision D8). */
export const contactStep = 1.3

/** The draw pile, the first player card and the reserve of tokens, in a column on the left of the board. */
export const leftColumnX = -boardWidth / 2 - gap - cardWidth / 2
/**
 * The first player card is in landscape: its right edge stays that of the column, as far from the Contacts, and it goes
 * out of the table on the left (review of Romain, 10/12/2026).
 */
export const firstPlayerX = leftColumnX + cardWidth / 2 - cardHeight / 2
/** The cards discarded during the turn, a pile over its notch of the left edge of the board. */
export const turnDiscardX = -boardWidth / 2 + notchDepth - cardWidth / 2

/**
 * While a player spreads their discards on their Contacts, the cards are laid out in a row from that notch over the sheet
 * music, within the board: each card can be taken, in any order (TurnDiscardLocator).
 */
export const isSpreadingDiscards = (rules: Rules, player?: PlayerColor) =>
  rules.game.rule?.id === RuleId.SpreadDiscards && rules.game.rule.player === player
export const spreadDiscardsMaxGap = boardWidth - 2 * notchDepth - cardWidth
/** Many discards overlap in that row: only the left part of each card shows, where its button goes (CardMenu). */
export const areDiscardsCrowded = (rules: Rules, player?: PlayerColor) => {
  const count = rules.material(MaterialType.CharacterCard).location(LocationType.TurnDiscard).player(player).length
  return isSpreadingDiscards(rules, player) && count > 1 && spreadDiscardsMaxGap / (count - 1) < cardWidth * 0.8
}

/**
 * Partner musicians on the right of the board, apprentices under them: each row starts over its notch of the right edge of
 * the board, "Musiciens Partenaires" on the top half, "Apprentis Partenaires" on the bottom half.
 */
export const partnersX = boardWidth / 2 - notchDepth + cardWidth / 2
/** Measured on the board: the centres of the two printed labels (Ludo: "encore descendre", 19/11/2026). */
export const musiciansY = -4.2
export const apprenticesY = 5.9

/** The first player card lies just above the cards discarded during the turn, under the draw pile (review of Romain, 10/12/2026). */
export const firstPlayerY = musiciansY - cardHeight / 2 - 0.7 - cardWidth / 2

/**
 * The hand, fanned out over the printed help at the bottom of the board, too small to be read there (a click on the board
 * shows it large). The help starts at 67.5 % of the height of the board.
 * It also uses the room on the left of the board, under the left column, and stops on the right before the buttons
 * "Atelier" and "Conservation" (SequenceButtons). A large radius: the cards are hardly turned (review of Romain, 10/12/2026).
 */
export const handY = 8.65
export const handRadius = 200
/** The buttons that choose the sequence of the turn, at the end of the lines of the help printed on the board (91.8 % of its width). */
export const sequenceButtonX = boardWidth * (0.918 - 0.5)
const handLeft = leftColumnX - cardWidth / 2
const handRight = sequenceButtonX - 1.5
export const handWidth = handRight - handLeft
export const handX = (handLeft + handRight) / 2
/** The fan stays within that width: the angle between its two outermost cards, in degrees. */
const handHalfAngle = Math.asin((handWidth - cardWidth) / 2 / handRadius)
export const handMaxAngle = (2 * handHalfAngle * 180) / Math.PI
/**
 * Two cards of the hand always overlap, hardly at the top where the fan is the widest, by this much (review of Romain,
 * 10/12/2026): the angle between them, in degrees. The default of the framework (3°) is meant for a radius of 100: here
 * it left 10 cm between two cards.
 */
const handTopOverlap = 0.2
export const handGapMaxAngle = (2 * Math.asin((cardWidth - handTopOverlap) / 2 / (handRadius + cardHeight / 2)) * 180) / Math.PI
/** The lowest point of the fan: the corner of its outermost cards. */
const handBottom = handY + handRadius * (1 - Math.cos(handHalfAngle)) + (cardHeight / 2) * Math.cos(handHalfAngle) + (cardWidth / 2) * Math.sin(handHalfAngle)

/**
 * The reserve of tokens, in the left column, level with the row of the ducats, the woods and the studies of the board
 * (59.7 % of its height; review of Romain, 10/12/2026).
 */
export const reserveY = (boardHeight * (59.7 - 50)) / 100

/** The row of Contacts of Stradivarius and the packet of the draft, within the width of the board. */
export const rowX = -boardWidth / 2 + cardWidth / 2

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

/** The draw pile, at the top of the left column, just above the first player card. */
export const deckCenter: XYCoordinates = { x: leftColumnX, y: firstPlayerY - cardWidth / 2 - cardGap - cardHeight / 2 }

/** The musicians and the apprentices stay under the Master Luthier board. */
export const partnersMaxGap = masterRight - cardWidth / 2 - partnersX

// ------------------------------------------------------------------ the table

/** The table never changes size: deep piles of Contacts are squeezed instead (contactsMaxGap; review of Romain, 10/12/2026). */
export const tableBoundaries = {
  // 1 cm more on the left, for the first player card that goes out of the column (review of Romain, 10/12/2026)
  xMin: leftColumnX - cardWidth / 2 - margin - 1,
  xMax: masterRight + margin,
  yMin: masterTop - margin + yTrim,
  yMax: handBottom + margin - yTrim
}

/** How far the steps of a pile of Contacts can go up: its last card stays on the table. */
export const contactsMaxGap = contactsY - cardHeight / 2 - tableBoundaries.yMin

/**
 * Where the panel of a player is, beyond the left edge of the table: the panels are drawn over the screen
 * (PlayerPanels), in a column from the player who looks at the table, 20 % of the height of the screen each.
 */
export const panelSpot = (rules: Rules, player: PlayerColor, viewer?: PlayerColor): XYCoordinates => {
  const players = tablePlayers(rules)
  const first = viewer === undefined ? 0 : Math.max(0, players.indexOf(viewer))
  const seat = (players.indexOf(player) - first + players.length) % players.length
  const { xMin, yMin, yMax } = tableBoundaries
  return { x: xMin - cardWidth, y: yMin + (yMax - yMin) * (0.1 + seat * 0.215) }
}
