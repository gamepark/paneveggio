import { css } from '@emotion/react'
import { PlayMoveButton, PlayMoveButtonProps } from '@gamepark/react-game'
import { tutorialShine, useTutorialShine } from '../tutorial/useTutorialShine'

/** A button of the header, which shines when the tutorial waits for its move (useTutorialShine) */
export const HeaderButton = (props: PlayMoveButtonProps) => {
  const shine = useTutorialShine([props.move])
  return <PlayMoveButton css={shine ? [positioned, tutorialShine] : undefined} {...props} />
}

/** The shine of the tutorial is laid over the button */
const positioned = css`
  position: relative;
`
