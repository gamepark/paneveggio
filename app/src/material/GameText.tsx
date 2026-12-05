import { css } from '@emotion/react'
import { PlayerColor } from '@gamepark/paneveggio/PlayerColor'
import { usePlayerId } from '@gamepark/react-game'
import { Trans } from 'react-i18next'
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

const Icon = ({ image }: { image: string }) => <img src={image} alt="" css={icon} />

/** A token in the colour of the player who reads the text. */
const TokenIcon = ({ images }: { images: Record<PlayerColor, string> }) => <Icon image={images[usePlayerId<PlayerColor>() ?? PlayerColor.Red]} />

/** The icons of the texts: `<wood/>`, `<ducat/>`… in the translations, after the word they illustrate. */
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
  violin: <TokenIcon images={violinImages} />
}

/**
 * A text of the tutorial or of a help, with an icon next to every concept (review of Romain, 04/12/2026: "quand on parle de
 * l'action étude, toujours remettre l'icone Étude").
 */
export const GameText = ({ id, values }: { id: string; values?: Record<string, unknown> }) => <Trans i18nKey={id} values={values} components={components} />

const icon = css`
  height: 1.2em;
  margin: 0 0.1em;
  vertical-align: -0.25em;
`
