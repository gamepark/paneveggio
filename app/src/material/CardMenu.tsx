import { css } from '@emotion/react'
import { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import { faBolt, faHand, faHandPointDown, faHandPointer, faLayerGroup, faRotateLeft, faTrashCan, faUserPlus } from '@fortawesome/free-solid-svg-icons'
import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { PlayMoveButton, RulesDialog, usePlay, useRules } from '@gamepark/react-game'
import { MaterialMove, MaterialRules, MoveItem } from '@gamepark/rules-api'
import { uniqBy } from 'es-toolkit'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ActionCrafting } from '../images/Images'
import { cardHeight, cardWidth, tokenDiameter } from '../locators/TableLayout'
import { MenuButton } from './MenuButton'

type Rules = MaterialRules<PlayerColor, MaterialType, LocationType>
type Move = MaterialMove<PlayerColor, MaterialType, LocationType>

/** What a button of a card does: an action of getCardAction, or the choice of the place where a card goes. */
export type CardAction = {
  action: string
  move?: Move
  /** The card to select, or to unselect when it is: its places then show their button. */
  select?: number
  selected?: boolean
  /** The place where the selected card goes: the card is unselected first. */
  place?: boolean
}

const icons: Record<string, IconDefinition> = {
  discard: faTrashCan,
  place: faUserPlus,
  draw: faLayerGroup,
  take: faHand,
  'take-back': faRotateLeft,
  activate: faBolt,
  choose: faHandPointer,
  select: faHandPointer,
  'put-here': faHandPointDown
}

/** Between two buttons of a card, side by side. */
const step = 1.9
/** Between the buttons of two cards next to each other in a crowded hand, one above the other. */
const shift = 1.9

/**
 * The buttons of a card that has something to do now: discard it, play it, take it back… (review of Romain, 04/12/2026: "un
 * bouton Défausser sur chaque carte en main"), at the bottom of the card; the button that discards it is astride its top
 * edge (review of Romain, 10/12/2026). In a crowded hand, they are on the left part of the card, the one that shows, and
 * every other card has them further inside the card: they would overlap.
 */
export const CardMenu = ({ actions, crowded, raised }: { actions: CardAction[]; crowded?: boolean; raised?: boolean }) => {
  const play = usePlay()
  const rules = useRules<Rules>()
  const cards = rules?.material(MaterialType.CharacterCard)
  const unselectAll = () => {
    for (const move of cards?.selected().unselectItems() ?? []) play(move, { transient: true })
  }
  const getOnClick = ({ move, select, selected, place }: CardAction) => {
    if (select !== undefined) {
      return () => {
        unselectAll()
        if (!selected && cards) play(cards.index(select).selectItem(), { transient: true })
      }
    }
    if (!place) return undefined
    return () => {
      unselectAll()
      play(move!)
    }
  }
  const isOnTop = (action: CardAction) => action.action === 'discard'
  return (
    <>
      {actions.map((action) => {
        const top = isOnTop(action)
        const row = actions.filter((other) => isOnTop(other) === top)
        const y = top ? -cardHeight / 2 + (raised ? shift : 0) : cardHeight / 2 - 1.3 - (raised ? shift : 0)
        return (
          <MenuButton
            key={action.action}
            move={action.move}
            onClick={getOnClick(action)}
            icon={icons[action.action]}
            label={`card.action.${action.action}`}
            highlight={action.selected}
            x={(crowded ? -1.8 : 0) + (row.indexOf(action) - (row.length - 1) / 2) * step}
            y={y}
            css={overOwnCard}
          />
        )
      })}
    </>
  )
}

/** The button of a pile of Contacts where the card to place can go, on the board of its player (cm from its centre). */
export const PlaceButton = ({ move, x, y }: { move: Move; x: number; y: number }) => {
  const play = usePlay()
  const rules = useRules<Rules>()
  const onClick = () => {
    for (const unselect of rules?.material(MaterialType.CharacterCard).selected().unselectItems() ?? []) play(unselect, { transient: true })
    play(move)
  }
  return <MenuButton onClick={onClick} icon={faHandPointDown} label="card.action.put-here" x={x} y={y} lifted />
}

type WoodMove = MoveItem

/** The slots of a card are 1.53 cm apart: the buttons of two slots do not overlap. */
const slotButtonSize = 1.5

/**
 * Crafting: the button of a free slot of a musician where a wood can go, on the right of the slot, which stays in sight
 * (`x` and `y`: the slot, in % of the card). With woods of several qualities in stock, it asks which one (review of Romain,
 * 04/12/2026).
 */
export const SlotButton = ({ moves, x, y }: { moves: WoodMove[]; x: number; y: number }) => {
  const { t } = useTranslation()
  const play = usePlay()
  const [open, setOpen] = useState(false)
  const rules = useRules<Rules>()
  if (!rules) return null
  const quality = (wood: number) => 1 + rules.material(MaterialType.LutherieToken).location(LocationType.OnViolin).parent(wood).length
  const choices = uniqBy(moves, (move) => quality(move.itemIndex)).sort((a, b) => quality(a.itemIndex) - quality(b.itemIndex))
  return (
    <>
      <MenuButton
        onClick={() => (choices.length > 1 ? setOpen(true) : play(choices[0]))}
        icon={ActionCrafting}
        glyph
        label="violin.craft"
        size={slotButtonSize}
        x={(x / 100 - 0.5) * cardWidth + (tokenDiameter + slotButtonSize) / 2}
        y={(y / 100 - 0.5) * cardHeight}
      />
      <RulesDialog open={open} close={() => setOpen(false)}>
        <div css={dialog}>
          <h2>{t('wood.choose')}</h2>
          <div css={buttons}>
            {choices.map((move) => (
              <PlayMoveButton key={move.itemIndex} move={move} onPlay={() => setOpen(false)}>
                {t('wood.quality', { quality: quality(move.itemIndex) })}
              </PlayMoveButton>
            ))}
          </div>
        </div>
      </RulesDialog>
    </>
  )
}

const dialog = css`
  padding: 0.6em 1em 1em;
  font-size: 3em;
  h2 {
    margin: 0 1.5em 0.5em 0;
  }
`

const buttons = css`
  display: flex;
  justify-content: center;
  gap: 1em;
`

/**
 * The button of a card keeps its place and its size when the card grows under the pointer, above the enlarged card, so that
 * it can always be clicked (Ludo, 04/12/2026): the menu is the next element after its card.
 */
const overOwnCard = css`
  *:hover + * > & {
    translate: 0 0 15em;
  }
`
