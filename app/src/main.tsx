import { PaneveggioAI } from '@gamepark/paneveggio/ai/PaneveggioAI'
import { PaneveggioOptionsSpecV2 } from '@gamepark/paneveggio/PaneveggioOptions'
import { PaneveggioRules } from '@gamepark/paneveggio/PaneveggioRules'
import { PaneveggioSetup } from '@gamepark/paneveggio/PaneveggioSetup'
import { css } from '@emotion/react'
import { GameProvider } from '@gamepark/react-game'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { gameAnimations } from './animations/GameAnimations'
import { App } from './App'
import { RulesHelp } from './headers/RulesHelp'
import { Locators } from './locators/Locators'
import { Material, materialI18n } from './material/Material'
import { PaneveggioScoring } from './scoring/PaneveggioScoring'
import { Tutorial } from './tutorial/Tutorial'
import { PaneveggioHistory } from './history/PaneveggioHistory'

/**
 * The texts of the header are long (many choices): smaller than the default 4.5em (Ludo, 19/11/2026), and smaller still, on
 * 2 lines, when they do not fit (FittedHeader).
 */
const theme = {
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

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GameProvider
      game="paneveggio"
      Rules={PaneveggioRules}
      optionsSpec={PaneveggioOptionsSpecV2}
      GameSetup={PaneveggioSetup}
      material={Material}
      materialI18n={materialI18n}
      locators={Locators}
      animations={gameAnimations}
      theme={theme}
      rulesHelp={RulesHelp}
      ai={PaneveggioAI}
      scoring={new PaneveggioScoring()}
      tutorial={new Tutorial()}
      logs={new PaneveggioHistory()}
    >
      <App />
    </GameProvider>
  </StrictMode>
)
