import { css, keyframes } from '@emotion/react'
import { usePlayerId, useRules } from '@gamepark/react-game'
import { MaterialMove, MaterialRules } from '@gamepark/rules-api'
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

/**
 * The button the tutorial waits for: the band of light of the framework sweeps it, as it sweeps the items the tutorial
 * highlights (shineEffect). The band slides inside a pseudo-element the size of the button (as maskedShineEffect does),
 * rather than in a larger one clipped by the button: overflow: hidden would cut the label beside the buttons of the
 * material, and flatten them. The button must be positioned.
 */
const slide = keyframes`
  0% {
    background-position: 100% 100%;
  }
  50%, 100% {
    background-position: 0 0;
  }
`
export const tutorialShine = css`
  &:after {
    content: '';
    position: absolute;
    pointer-events: none;
    inset: 0;
    z-index: 1;
    border-radius: inherit;
    background: linear-gradient(
      to bottom right,
      rgba(255, 255, 255, 0) 0%,
      rgba(255, 255, 255, 0) 34%,
      rgba(255, 255, 255, 0.7) 50%,
      rgba(255, 255, 255, 0) 66%,
      rgba(255, 255, 255, 0) 100%
    );
    background-size: 300% 300%;
    animation: ${slide} 2s linear infinite;
  }
`
