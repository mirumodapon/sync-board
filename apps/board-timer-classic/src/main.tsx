import { render } from 'preact'
import { startThemeSync } from '@sync-board/ui'
import { DEFAULT_BOARD_THEME } from '@sync-board/theme'
import './styles.css'

startThemeSync(DEFAULT_BOARD_THEME)

function App() {
  return (
    <main class="min-h-dvh grid place-items-center bg-board-bg text-board-fg">
      <span class="text-[20vw] font-bold tabular-nums">00:00</span>
    </main>
  )
}

render(<App />, document.getElementById('app')!)
