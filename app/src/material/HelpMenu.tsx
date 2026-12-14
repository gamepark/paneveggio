import { css } from '@emotion/react'
import { faHandHoldingHand } from '@fortawesome/free-solid-svg-icons'
import { CustomMoveType, Resource } from '@gamepark/paneveggio/material/CustomMoveType'
import { PlayMoveButton, RulesDialog } from '@gamepark/react-game'
import { CustomMove } from '@gamepark/rules-api'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Ducat, Study } from '../images/Images'
import { helpStudyX } from '../locators/MasterBoardLayout'
import { MenuButton } from './MenuButton'

/**
 * Help of the Master Luthier (RULES p. 8), on its help area: 1 token blocked there (−1 PP at the end of the game) for
 * 1 ducat or 1 study. While the player can ask for it, a button stands next to "L ➜ ducat / study" drawn on the band; `y` is
 * the band, in cm from the centre of the board. It opens a dialog that explains the help, where the player chooses the
 * resource (Ludo, 19/11/2026).
 * The same button stands in the empty Studies area of the player who may change their sheet music (`x` given, in cm from
 * the centre of their board): it offers the study only (review of Romain, 11/12/2026).
 */
export const HelpMenu = ({ moves, x = buttonX, y }: { moves: CustomMove<CustomMoveType, Resource>[]; x?: number; y: number }) => {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const ducat = moves.find((move) => move.data === Resource.Ducat)
  const study = moves.find((move) => move.data === Resource.Study)
  return (
    <>
      <MenuButton onClick={() => setOpen(true)} icon={faHandHoldingHand} label="help-area.title" size={1.3} x={x} y={y} />
      <RulesDialog open={open} close={() => setOpen(false)}>
        <div css={dialog}>
          <h2>{t('help-area.title')}</h2>
          <p>{t('help-area.text')}</p>
          <div css={buttons}>
            {ducat && (
              <PlayMoveButton move={ducat} onPlay={() => setOpen(false)}>
                <img src={Ducat} alt="" css={buttonIcon} />
                {t('help-area.ducat')}
              </PlayMoveButton>
            )}
            {study && (
              <PlayMoveButton move={study} onPlay={() => setOpen(false)}>
                <img src={Study} alt="" css={buttonIcon} />
                {t('help-area.study')}
              </PlayMoveButton>
            )}
          </div>
        </div>
      </RulesDialog>
    </>
  )
}

/** On the right of the study icon. */
const buttonX = helpStudyX + 1.6

const dialog = css`
  max-width: 40em;
  margin: 0 1em 1em;
  padding-top: 0.6em;
  font-size: 3em;
  h2 {
    margin: 0 1.5em 0.5em 0;
  }
  p {
    line-height: 1.4;
  }
`

const buttons = css`
  display: flex;
  justify-content: center;
  gap: 1em;
  margin-top: 1em;
`

const buttonIcon = css`
  height: 1.2em;
  vertical-align: middle;
  margin-right: 0.3em;
`
