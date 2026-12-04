import { PaneveggioAI } from '@gamepark/paneveggio/ai/PaneveggioAI'
import { PaneveggioOptionsSpecV2 } from '@gamepark/paneveggio/PaneveggioOptions'
import { PaneveggioRules } from '@gamepark/paneveggio/PaneveggioRules'
import { PaneveggioSetup } from '@gamepark/paneveggio/PaneveggioSetup'
import { GameProvider } from '@gamepark/react-game'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { gameAnimations } from './animations/GameAnimations'
import { App } from './App'
import { RulesHelp } from './headers/RulesHelp'
import { Locators } from './locators/Locators'
import { Material, materialI18n } from './material/Material'
import { PaneveggioScoring } from './scoring/PaneveggioScoring'
import { theme } from './theme'
import { Tutorial } from './tutorial/Tutorial'
import { PaneveggioHistory } from './history/PaneveggioHistory'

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
