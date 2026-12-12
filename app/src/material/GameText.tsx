import { css } from '@emotion/react'
import { faCheck, faHand, faTrashCan } from '@fortawesome/free-solid-svg-icons'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { usePlayerId } from '@gamepark/react-game'
import { TFunction } from 'i18next'
import { Trans, useTranslation } from 'react-i18next'
import {
  ActionCrafting,
  ActionRelation,
  ActionRestoration,
  ActionStudy,
  ActionWood,
  Ducat,
  lutherieImages,
  Note,
  Star,
  Study,
  violinImages
} from '../images/Images'
import { gold, outline, shiftLeftColor } from '../tutorial/tutorialColors'

const Icon = ({ image }: { image: string }) => <img src={image} alt="" css={icon} />

/** A token in the colour of the player who reads the text. */
const TokenIcon = ({ images }: { images: Record<PlayerColor, string> }) => <Icon image={images[usePlayerId<PlayerColor>() ?? PlayerColor.Red]} />

/** An arrow drawn as on the sheet music of the tutorial: solid to the right, dashed to the left */
const ShiftArrow = ({ color, left }: { color: string; left?: boolean }) => (
  <svg viewBox="0 0 24 10" css={shiftArrow} style={left ? { transform: 'scaleX(-1)' } : undefined}>
    <path d="M 1 5 H 16" stroke={outline} strokeWidth={3.4} strokeLinecap="round" strokeDasharray={left ? '3 2' : undefined} />
    <path d="M 1 5 H 16" stroke={color} strokeWidth={2} strokeLinecap="round" strokeDasharray={left ? '3 2' : undefined} />
    <path d="M 14 1 L 23 5 L 14 9 z" fill={color} stroke={outline} strokeWidth={1} />
  </svg>
)

const shiftArrow = css`
  height: 0.8em;
  width: 1.9em;
  margin: 0 0.2em;
  vertical-align: middle;
`

/** The icons of the texts: `<wood/>`, `<ducat/>`… in the translations, after the word they illustrate. */
const buttonIcon = css`
  margin: 0 0.15em;
  padding: 0.15em;
  border-radius: 50%;
  background: #f2b705;
  color: #3b2410;
`

const components = {
  bold: <strong />,
  italic: <em />,
  wood: <Icon image={ActionWood} />,
  study: <Icon image={ActionStudy} />,
  crafting: <Icon image={ActionCrafting} />,
  relation: <Icon image={ActionRelation} />,
  restoration: <Icon image={ActionRestoration} />,
  ducat: <Icon image={Ducat} />,
  studies: <Icon image={Study} />,
  pp: <Icon image={Star} />,
  note: <Icon image={Note} />,
  lutherie: <TokenIcon images={lutherieImages} />,
  violin: <TokenIcon images={violinImages} />,
  /** The button that discards a card (CardMenu) */
  discard: <FontAwesomeIcon icon={faTrashCan} css={buttonIcon} />,
  /** The button that resolves an action, next to its note (NoteMenu) */
  resolve: <FontAwesomeIcon icon={faCheck} css={buttonIcon} />,
  /** The buttons that draw or take a card (CardMenu, header) */
  hand: <FontAwesomeIcon icon={faHand} css={buttonIcon} />,
  /** The arrows of the tutorial that shift the notes (TutorialMarkContent NotesShift) */
  shiftRight: <ShiftArrow color={gold} />,
  shiftLeft: <ShiftArrow color={shiftLeftColor} left />
}

const sentenceGap = css`
  display: block;
  height: 0.5em;
`

/** With `gaps`, the line breaks of a text leave a gap between its sentences; the items of a list ("- ") stay close to what they complete */
const gapComponents = { ...components, gap: <span css={sentenceGap} /> }
const withSentenceGaps = (t: TFunction) => ((...args: Parameters<TFunction>) => String(t(...args)).replace(/\n(?!- )/g, '<gap/>')) as TFunction

/**
 * A text of the tutorial or of a help, with an icon next to every concept (review of Romain, 04/12/2026: "quand on parle de
 * l'action étude, toujours remettre l'icone Étude").
 */
export const GameText = ({ id, values, gaps }: { id: string; values?: Record<string, unknown>; gaps?: boolean }) => {
  const { t } = useTranslation()
  return gaps ? (
    <Trans i18nKey={id} values={values} components={gapComponents} t={withSentenceGaps(t)} />
  ) : (
    <Trans i18nKey={id} values={values} components={components} />
  )
}

const icon = css`
  height: 1.2em;
  margin: 0 0.1em;
  vertical-align: -0.25em;
`
