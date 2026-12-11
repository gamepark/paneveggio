import { MaterialType } from '@gamepark/paneveggio/material/MaterialType'
import { Tutorial } from './Tutorial'

let tutorial: Tutorial | undefined

/**
 * Whether the current step of the tutorial focuses something else than the notes: then the notes of the action being
 * played do not shine, they would draw the eye away from what the popup tells (Ludo, 11/12/2026: "votre bois est dans votre
 * stock mais c'est la note Étude qui est en lumière").
 */
export const isFocusAwayFromNotes = (game: { tutorial?: { step: number } }, context: unknown): boolean => {
  const state = game.tutorial
  if (!state) return false
  tutorial ??= new Tutorial()
  const focus = tutorial.steps[state.step]?.focus
  if (!focus) return false
  const materials: { type?: number }[] = focus(game as never, context as never).materials ?? []
  return !materials.some((material) => material.type === MaterialType.NoteToken)
}
