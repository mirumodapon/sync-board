import { render } from 'preact'
import { match, route, startThemeSync } from '@sync-board/ui'
import { Claim } from './pages/Claim.tsx'
import { Create } from './pages/Create.tsx'
import { Home } from './pages/Home.tsx'
import { Pair } from './pages/Pair.tsx'
import { Room } from './pages/Room.tsx'
import './styles.css'

startThemeSync()

function App() {
  const { path } = route.value
  let m: Record<string, string> | null
  if ((m = match('/new/:sport', path))) return <Create key={m.sport} sportId={m.sport!} />
  if ((m = match('/r/:code', path))) return <Room key={m.code} code={m.code!.toUpperCase()} />
  if (match('/pair', path)) return <Pair />
  if ((m = match('/claim/:code', path))) return <Claim pairCode={m.code!} />
  return <Home />
}

render(<App />, document.getElementById('app')!)
