import { css } from '@emotion/react'
import { CustomMoveType, Sequence } from '@gamepark/paneveggio/material/CustomMoveType'
import { RuleId } from '@gamepark/paneveggio/rules/RuleId'
import { useLegalMoves, usePlay, useRules } from '@gamepark/react-game'
import { CustomMove, isCustomMoveType, MaterialMove, MaterialRules } from '@gamepark/rules-api'
import { useRef } from 'react'
import { useTranslation } from 'react-i18next'

/**
 * The main buttons of the header, again on the board of the player, close to the sheet music (review of Romain, 04/12/2026:
 * what can be done from the header can be done from the table too).
 */
export const BoardActions = () => {
  const { t } = useTranslation()
  const play = usePlay()
  const rule = useRules<MaterialRules>()?.game.rule?.id
  const moves = useLegalMoves<MaterialMove>()
  // The next step may bring another button under the pointer: a double click must not play it.
  const lastClick = useRef(0)
  const onClick = (move: MaterialMove) => {
    const time = Date.now()
    if (time - lastClick.current < 300) return
    lastClick.current = time
    play(move)
  }
  return (
    <>
      {moves.map((move) => {
        const action = getAction(move, rule)
        return (
          action && (
            <button key={action} type="button" css={button} onClick={() => onClick(move)}>
              {t(`board.action.${action}`)}
            </button>
          )
        )
      })}
    </>
  )
}

const getAction = (move: MaterialMove, rule?: RuleId): string | undefined => {
  if (isCustomMoveType(CustomMoveType.ChooseSequence)(move)) return move.data === Sequence.Workshop ? 'workshop' : 'conservation'
  // The other ways to resolve (split, paid with a study) stay in the header.
  if (isCustomMoveType(CustomMoveType.Resolve)(move)) return isPlainResolve(move) ? 'resolve' : undefined
  if (isCustomMoveType(CustomMoveType.EndTurn)(move)) return 'end-turn'
  if (isCustomMoveType(CustomMoveType.Pass)(move)) {
    switch (rule) {
      case RuleId.PlayAction:
        return 'skip'
      case RuleId.Conservation:
      case RuleId.FinalSheetMusic:
      case RuleId.FinalApprentices:
        return 'done'
      default:
        return 'pass'
    }
  }
  return undefined
}

const isPlainResolve = (move: CustomMove) => !move.data?.split && !move.data?.payWithStudy

const button = css`
  padding: 0.15em 0.6em;
  border: none;
  border-radius: 0.3em;
  background: #ffd84a;
  color: #3b2412;
  font-family: inherit;
  font-size: 1em;
  font-weight: bold;
  white-space: nowrap;
  box-shadow: 0 0.05em 0.2em rgba(0, 0, 0, 0.6);
  pointer-events: auto;
  cursor: pointer;
  &:hover {
    background: #ffe78c;
  }
`
