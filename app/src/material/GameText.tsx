import { css } from '@emotion/react'
import { faCheck, faHand, faMusic, faTrashCan } from '@fortawesome/free-solid-svg-icons'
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
import { gold, shiftLeftColor } from '../tutorial/tutorialColors'

const Icon = ({ image }: { image: string }) => <img src={image} alt="" css={icon} />

/** The shape of an image in a button icon, as the glyphs of the buttons (MenuButton glyph) */
const GlyphIcon = ({ image }: { image: string }) => (
  <span css={[buttonIcon, glyphBox]}>
    <i css={glyph} style={{ maskImage: `url("${image}")`, WebkitMaskImage: `url("${image}")` }} />
  </span>
)

/** A token in the colour of the player who reads the text. */
const TokenIcon = ({ images }: { images: Record<PlayerColor, string> }) => <Icon image={images[usePlayerId<PlayerColor>() ?? PlayerColor.Red]} />

/**
 * A word underlined in the colour of the shift arrows of the tutorial: gold for the right, blue for the left (Ludo,
 * 12/12/2026: instead of drawing the arrows in the text, "juste souligné c'est plus discret")
 */
const shiftWord = (color: string) => css`
  text-decoration: underline;
  text-decoration-color: ${color};
  text-decoration-thickness: 0.18em;
  text-underline-offset: 0.18em;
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
  /** The buttons that choose the sequence of the turn (SequenceButtons): a music note for the Workshop, a violin for the Conservation */
  workshop: <FontAwesomeIcon icon={faMusic} css={buttonIcon} />,
  conservation: <GlyphIcon image={ActionCrafting} />,
  /** The words "right" and "left" of the shift of the notes, in the colours of its arrows (TutorialMarkContent NotesShift) */
  right: <span css={shiftWord(gold)} />,
  left: <span css={shiftWord(shiftLeftColor)} />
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

const glyphBox = css`
  display: inline-flex;
  vertical-align: -0.2em;
`

const glyph = css`
  display: block;
  width: 1em;
  height: 1em;
  background: currentColor;
  mask-size: contain;
  mask-repeat: no-repeat;
  mask-position: center;
`

const icon = css`
  height: 1.2em;
  margin: 0 0.1em;
  vertical-align: -0.25em;
`
