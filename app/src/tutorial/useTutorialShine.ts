import { css, keyframes } from '@emotion/react'
import { usePlayerId, useRules } from '@gamepark/react-game'
import { MaterialMove, MaterialRules } from '@gamepark/rules-api'
import { gold } from '../theme'
import { Tutorial } from './Tutorial'
import { panelShiningSteps } from './TutorialMark'

let tutorial: Tutorial | undefined

/**
 * Whether one of these moves is the one the current step of the tutorial waits for the player to play: its button shines,
 * to show where to click (Ludo, 11/12/2026: "mettre en lumière la poubelle… fais pareil pour les autres boutons").
 */
export const useTutorialShine = (moves: (MaterialMove | undefined)[]): boolean => {
  const game = useRules<MaterialRules>()?.game
  const me = usePlayerId()
  const state = game?.tutorial
  if (!game || !state || state.stepComplete) return false
  tutorial ??= new Tutorial()
  const expected = tutorial.steps[state.step]?.move
  if (!expected?.filter || expected.auto || (expected.player ?? me) !== me) return false
  return moves.some((move) => move !== undefined && expected.filter!(move as Parameters<typeof expected.filter>[0], game))
}

/** The player whose panel shines during the current step of the tutorial: it shows where to click to display their area */
export const useTutorialShiningPanel = (): number | undefined => {
  const state = useRules<MaterialRules>()?.game?.tutorial
  if (!state) return undefined
  tutorial ??= new Tutorial()
  const step = tutorial.steps[state.step]
  return step && panelShiningSteps.get(step)
}

/** The button the tutorial waits for: it pulses with a golden glow */
const pulse = keyframes`
  from { box-shadow: 0 0 0.2em 0.1em ${gold}; }
  to { box-shadow: 0 0 0.9em 0.45em ${gold}; }
`
export const tutorialShine = css`
  animation: ${pulse} 0.8s ease-in-out infinite alternate;
`
