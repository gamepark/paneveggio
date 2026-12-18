import { css } from '@emotion/react'
import { IconDefinition } from '@fortawesome/fontawesome-svg-core'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { ItemButtonProps, ItemMenuButton } from '@gamepark/react-game'
import { CSSProperties, HTMLAttributes } from 'react'
import { useTranslation } from 'react-i18next'
import { MaterialMove } from '@gamepark/rules-api'
import { tutorialShine, useTutorialShine } from '../tutorial/useTutorialShine'
import { gold, goldLight, ink, parchment, wood, woodDark, woodLight } from '../theme'

type Props = Omit<ItemButtonProps, 'label'> &
  Omit<HTMLAttributes<HTMLButtonElement>, 'children'> & {
    /** A Font Awesome glyph, the image of what the action is about, or a short text (a number). */
    icon: IconDefinition | string
    text?: boolean
    /** The image is shown as a glyph, its shape only in the colour of the Font Awesome icons, rather than in its colours. */
    glyph?: boolean
    /** What the button does, a translation key: it comes up beside the button under the pointer. */
    label: string
    values?: Record<string, unknown>
    /** Where the button stands, in cm from the middle of the item (not in its own em, unlike ItemMenuButton). */
    x?: number
    y?: number
    /** The diameter of the disc, in cm. */
    size?: number
    /** The label is always written beside the disc, instead of coming up under the pointer. */
    labelVisible?: boolean
    /** The item picked, waiting for the place it goes to: the disc turns to gold. */
    highlight?: boolean
    /** Above a card that grows under the pointer, when the button is not the one of that card. */
    lifted?: boolean
    /** The moves of a button that plays them itself (onClick), for the tutorial to make it shine when it waits for one of them */
    shineMoves?: MaterialMove[]
  }

/** The diameter of the disc in its own em. */
const disc = 2.2
/** The labels that come up under the pointer are as large whatever the size of their disc, in cm; a label always written follows its disc. */
const labelSize = 0.7
const defaultSize = 1.6

/**
 * The buttons laid over the material (review of Romain, 09/12/2026: every action of an item is a button, a click on the
 * item opens its help): a disc of the wood of the boards, rimmed with gold, as in the other games (skyrift). The glyph says
 * what it does, the words come up under the pointer.
 */
export const MenuButton = ({ icon, text, glyph, label, values, x = 0, y = 0, size = defaultSize, labelVisible, labelPosition = 'right', highlight, lifted, shineMoves = [], ...props }: Props) => {
  const { t } = useTranslation()
  const shine = useTutorialShine([props.move, ...shineMoves])
  const fontSize = size / disc
  return (
    <ItemMenuButton
      x={x / fontSize}
      y={y / fontSize}
      label={t(label, values ?? {})}
      labelPosition={labelPosition}
      css={[button, labelVisible && visibleLabel, labelPosition === 'left' && leftLabel, (highlight || shine) && highlighted, lifted && lift, shine && tutorialShine]}
      style={{ fontSize: `${fontSize}em`, '--label-size': `${(labelVisible ? (labelSize * size) / defaultSize : labelSize) / fontSize}em` } as CSSProperties}
      {...props}
    >
      {typeof icon !== 'string' ? (
        <FontAwesomeIcon icon={icon} />
      ) : text ? (
        <b>{icon}</b>
      ) : glyph ? (
        <i style={{ maskImage: `url("${icon}")`, WebkitMaskImage: `url("${icon}")` }} />
      ) : (
        <img src={icon} alt="" />
      )}
    </ItemMenuButton>
  )
}

const button = css`
  width: ${disc}em;
  height: ${disc}em;
  padding: 0;
  border-radius: 50%;
  background: radial-gradient(circle at 50% 35%, ${woodLight}, ${wood} 60%, ${woodDark});
  border: 0.12em solid ${gold};
  color: ${goldLight};
  font-family: inherit;
  box-shadow:
    0 0.15em 0.4em rgba(0, 0, 0, 0.6),
    inset 0 0 0.25em rgba(0, 0, 0, 0.6);
  transition:
    border-color 150ms ease,
    box-shadow 150ms ease,
    color 150ms ease;

  /* No filter here: it would flatten the button, and its label lifted above the table would fall back under its neighbours. */
  &:hover:not(:disabled) {
    background: radial-gradient(circle at 50% 35%, #a86a3d, ${woodLight} 60%, ${wood});
    border-color: ${goldLight};
    color: white;
    box-shadow:
      0 0 0.5em ${gold},
      0 0.25em 0.5em rgba(0, 0, 0, 0.6);
  }

  &:disabled {
    background: #555;
    border-color: #444;
    color: #999;
    cursor: default;
  }

  > svg {
    font-size: 1.05em;
    filter: drop-shadow(0 0.05em 0.05em rgba(0, 0, 0, 0.8));
  }

  > img {
    width: 1.4em;
    height: 1.4em;
    object-fit: contain;
    filter: drop-shadow(0 0.05em 0.1em rgba(0, 0, 0, 0.8));
  }

  /* The shape of an image, filled with the colour of the text as a Font Awesome icon is. */
  > i {
    display: inline-block;
    vertical-align: middle;
    width: 1.4em;
    height: 1.4em;
    background: currentColor;
    mask: center / contain no-repeat;
    -webkit-mask: center / contain no-repeat;
    filter: drop-shadow(0 0.05em 0.05em rgba(0, 0, 0, 0.8));
  }

  > b {
    font-size: 1.2em;
    text-shadow: 0 0.05em 0.05em rgba(0, 0, 0, 0.8);
  }

  /* The label: out of the way of the pointer while hidden, and well above the table once shown, over the next cards. Once shown,
     it is part of the button: a click on it plays the button (it is in the button element). */
  > span {
    transform: translate(var(--label-x, 100%), -50%) translateZ(var(--label-z, 10em));
    padding: 0.2em 0.6em;
    border: 0.1em solid ${gold};
    border-radius: 0.35em;
    background: ${woodDark};
    color: ${goldLight};
    font-size: var(--label-size);
    font-weight: 700;
    letter-spacing: 0.02em;
    box-shadow: 0 0.12em 0.35em rgba(0, 0, 0, 0.6);
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.15s ease-in-out;
  }

  &:hover > span,
  &:focus-visible > span {
    opacity: 1;
  }

  &:hover > span {
    pointer-events: auto;
  }
`

const visibleLabel = css`
  > span {
    /* Behind the disc, which it goes under a little. */
    --label-z: -0.1em;
    opacity: 1;
    pointer-events: auto;
  }
`

/** The label on the left of the disc. */
const leftLabel = css`
  > span {
    --label-x: -100%;
  }
`

const highlighted = css`
  background: radial-gradient(circle at 50% 35%, ${parchment}, ${goldLight} 40%, ${gold});
  border-color: ${goldLight};
  color: ${ink};

  > svg,
  > i {
    filter: none;
  }
`

/** A hovered card rises 20 cm above the table (CardHover), the menus 15 cm. */
const lift = css`
  translate: 0 0 6em;
`
