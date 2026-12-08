import { render } from 'preact'
import { ThemeSwitch, appliedTheme, setLocalTheme, startThemeSync } from '@sync-board/ui'
import './styles.css'

startThemeSync()

function App() {
  return (
    <main class="min-h-dvh flex flex-col items-center justify-center gap-6 p-6">
      <h1 class="text-4xl font-bold">Sync Board</h1>
      <ThemeSwitch
        value={appliedTheme.value}
        onChange={(id) => {
          setLocalTheme(id)
          appliedTheme.value = id
        }}
      />
      <a class="btn btn-primary" href="/board-timer-classic/">
        board-timer-classic
      </a>
    </main>
  )
}

render(<App />, document.getElementById('app')!)
