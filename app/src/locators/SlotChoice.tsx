import { css } from '@emotion/react'
import { LocationType } from '@gamepark/paneveggio/material/LocationType'
import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { PlayMoveButton, RulesDialog, useLegalMoves, usePlay, useRules } from '@gamepark/react-game'
import { isMoveItemType, Location, MaterialMove, MaterialRules } from '@gamepark/rules-api'
import { getSelected } from '../material/selection'
import { uniqBy } from 'es-toolkit'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'

/**
 * Crafting with several woods in stock: a click on a free slot asks for the quality of the wood to put there (review of
 * Romain, 04/12/2026). With a wood selected before, or a single one, the slot itself plays the click (MusicianSlotDescription).
 */
export const SlotChoice = ({ location }: { location: Location }) => {
  const { t } = useTranslation()
  const play = usePlay()
  const [open, setOpen] = useState(false)
  const rules = useRules<MaterialRules<PlayerColor, MaterialType, LocationType>>()
  const moves = useLegalMoves<MaterialMove<PlayerColor, MaterialType, LocationType>>()
    .filter(isMoveItemType(MaterialType.ViolinToken))
    .filter((move) => move.location.type === LocationType.MusicianSlot && move.location.parent === location.parent && move.location.id === location.id)
  if (!rules || moves.length < 2 || getSelected(rules, MaterialType.ViolinToken).length) return null
  const quality = (wood: number) => 1 + rules.material(MaterialType.LutherieToken).location(LocationType.OnViolin).parent(wood).length
  const choices = uniqBy(moves, (move) => quality(move.itemIndex)).sort((a, b) => quality(a.itemIndex) - quality(b.itemIndex))
  return (
    // The events of the dialog go up to the card too, through React: they would open its help or drag it.
    <span onPointerDown={(event) => event.stopPropagation()}>
      <button type="button" css={slot} title={t('wood.choose')} onClick={() => (choices.length > 1 ? setOpen(true) : play(choices[0]))} />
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
    </span>
  )
}

const slot = css`
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  padding: 0;
  border: none;
  border-radius: 50%;
  background: transparent;
  pointer-events: auto;
  cursor: pointer;
  &:hover {
    background: rgba(255, 255, 255, 0.3);
  }
`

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
