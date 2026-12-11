import { css } from '@emotion/react'
import { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import { faBolt, faHand, faHandPointDown, faHandPointer, faRotateLeft, faTrashCan, faUserPlus } from '@fortawesome/free-solid-svg-icons'
import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { UseApprentice } from '@gamepark/paneveggio/rules/PlayActionRule'
import { PlayMoveButton, RulesDialog, usePlay, useRules } from '@gamepark/react-game'
import { MaterialMove, MaterialRules, MoveItem } from '@gamepark/rules-api'
import { uniqBy } from 'es-toolkit'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cardName } from '../headers/HeaderUtils'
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
  /** An apprentice used for any number of ducats: the button asks how many. */
  choices?: Move[]
}

const icons: Record<string, IconDefinition> = {
  discard: faTrashCan,
  place: faUserPlus,
  draw: faHand,
  take: faHand,
  'take-back': faRotateLeft,
  activate: faBolt,
  choose: faHandPointer,
  select: faHandPointer,
  'put-here': faHandPointDown
}

/** Between the buttons of two cards next to each other in a crowded hand, one above the other. */
const shift = 1.9
/**
 * "Activer" (a partner apprentice, a musician) is in the middle of its card, slightly on the left, in cm from its centre
 * (values set by Romain, 10/12/2026).
 */
const activatePosition = { x: -0.6, y: 0.4 }

/**
 * The buttons of a card that has something to do now: discard it, play it, take it back… (review of Romain, 04/12/2026: "un
 * bouton Défausser sur chaque carte en main"). The buttons that discard it or place it are astride its top edge, the
 * others in its very middle (review of Romain, 10/12/2026). In a crowded hand, they are on the left part of the card, the
 * one that shows, and every other card has them lower: they would overlap.
 */
export const CardMenu = ({ actions, crowded, raised }: { actions: CardAction[]; crowded?: boolean; raised?: boolean }) => {
  const { t } = useTranslation()
  const play = usePlay()
  const rules = useRules<Rules>()
  const [choices, setChoices] = useState<Move[]>()
  const cards = rules?.material(MaterialType.CharacterCard)
  const unselectAll = () => {
    for (const move of cards?.selected().unselectItems() ?? []) play(move, { transient: true })
  }
  const getOnClick = ({ move, select, selected, place, choices }: CardAction) => {
    if (choices) return () => setChoices(choices)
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
  // No two buttons of a card share a place: the rules never offer to discard and to place the same card at once, nor two of
  // the actions of the middle.
  const getPosition = ({ action }: CardAction) => {
    if (action === 'activate') return activatePosition
    const top = action === 'discard' || action === 'place'
    return { x: crowded ? -1.8 : 0, y: (top ? -cardHeight / 2 : 0) + (raised ? shift : 0) }
  }
  return (
    <>
      {actions.map((action) => {
        const { x, y } = getPosition(action)
        return (
          <MenuButton
            key={action.action}
            move={action.move}
            onClick={getOnClick(action)}
            icon={icons[action.action]}
            label={`card.action.${action.action}`}
            highlight={action.selected}
            x={x}
            y={y}
            shineMoves={action.choices}
            css={overOwnCard}
          />
        )
      })}
      <RulesDialog open={choices !== undefined} close={() => setChoices(undefined)}>
        {choices && (
          <div css={dialog}>
            <h2>{cardName(t, (choices[0] as { data: UseApprentice }).data.card)}</h2>
            <div css={buttons}>
              {choices.map((move) => {
                const { x } = (move as { data: UseApprentice }).data
                return (
                  <PlayMoveButton key={x} move={move} onPlay={() => setChoices(undefined)}>
                    {t('apprentice.ducats', { x })}
                  </PlayMoveButton>
                )
              })}
            </div>
          </div>
        )}
      </RulesDialog>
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
  return <MenuButton onClick={onClick} shineMoves={[move]} icon={faHandPointDown} label="card.action.put-here" x={x} y={y} lifted />
}

type WoodMove = MoveItem

/** The slots of a card are 1.53 cm apart: the buttons of two slots do not overlap. */
export const slotButtonSize = 1.5
/** The button of a slot is on the right of its token, against it: the same for the wood to put and for the violin to restore. */
export const slotButtonReach = (tokenDiameter + slotButtonSize) / 2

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
        shineMoves={moves}
        icon={ActionCrafting}
        glyph
        label="violin.craft"
        size={slotButtonSize}
        x={(x / 100 - 0.5) * cardWidth + slotButtonReach}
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
