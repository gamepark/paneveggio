import { css } from '@emotion/react'
import Background from './images/workshop.webp'

/** The colours of the printed material: the parchment and the wood of the boards. */
export const parchment = '#f3e6cc'
export const ink = '#3b2412'
export const wood = '#6b3d1e'
export const woodLight = '#85502b'
export const woodDark = '#4a2812'
export const gold = '#c79a3e'
export const goldLight = '#f0d48a'

/**
 * The windows are sheets of parchment in a wooden frame, over the workshop of the luthier, without text nor logo (review of
 * Romain, 04/12/2026).
 */
export const theme = {
  root: {
    background: {
      image: Background,
      overlay: 'rgba(24, 13, 6, 0.5)'
    }
  },
  palette: {
    primary: wood,
    primaryHover: woodLight,
    primaryActive: woodDark,
    primaryLight: '#f9f1e0',
    primaryLighter: '#ecdab8',
    surface: parchment,
    onSurface: ink,
    onSurfaceFocus: '#e6d3ad',
    onSurfaceActive: '#d9c293',
    disabled: '#85735c'
  },
  dialog: {
    backgroundColor: parchment,
    color: ink,
    container: css`
      box-shadow:
        0 0 0 2px ${gold},
        0 0 0 8px ${wood},
        0 0 0 10px ${woodDark},
        0 6px 30px 10px rgba(0, 0, 0, 0.6);
    `
  },
  timeStats: {
    thinkBackground: '#ecdab8',
    waitBackground: '#d9c293'
  },
  /**
   * The texts of the header are long (many choices): smaller than the default 4.5em (Ludo, 19/11/2026), and smaller still, on
   * 2 lines, when they do not fit (FittedHeader).
   */
  header: {
    bar: css`
      display: flex;
      align-items: center;
      justify-content: center;
      h1 {
        font-size: calc(3.4em * var(--header-fit, 1));
        line-height: 1.2;
        margin: 0;
        max-width: 100%;
        white-space: normal;
        text-wrap: balance;
      }
      /*
       * A button that cannot be clicked now (the tutorial keeps them all but one until its popup is closed) stays readable
       * on the dark bar: the default grey at half opacity disappears there (Ludo, 23/11/2026).
       */
      h1 button:disabled {
        color: rgba(255, 255, 255, 0.55);
        border-color: rgba(255, 255, 255, 0.55);
        opacity: 1;
      }
    `
  }
}
