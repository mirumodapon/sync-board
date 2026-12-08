import { render } from 'preact'
import {
  STATIC_BUILD,
  UpdatePrompt,
  match,
  registerServiceWorker,
  route,
  startThemeSync,
} from '@sync-board/ui'
import { Claim } from './pages/Claim.tsx'
import { Create } from './pages/Create.tsx'
import { Join } from './pages/Join.tsx'
import { Home } from './pages/Home.tsx'
import { Pair } from './pages/Pair.tsx'
import { Room } from './pages/Room.tsx'
import { SoloList } from './pages/SoloList.tsx'
import { SoloRoom } from './pages/SoloRoom.tsx'
import './styles.css'

startThemeSync()

function App() {
  const { path } = route.value
  let m: Record<string, string> | null
  if ((m = match('/new/:sport', path)))
    return <Create key={m.sport} sportId={m.sport!} solo={STATIC_BUILD} />
  // Without a server only offline boards exist.
  if (STATIC_BUILD && /^\/(r|join|pair|claim)(\/|$)/.test(path)) return <Home />
  if ((m = match('/r/:code', path))) return <Room key={m.code} code={m.code!.toUpperCase()} />
  if (match('/solo', path)) return <SoloList />
  if ((m = match('/solo/new/:sport', path)))
    return <Create key={`solo-${m.sport}`} sportId={m.sport!} solo />
  if ((m = match('/solo/:id', path))) return <SoloRoom key={m.id} boardId={m.id!} />
  if (match('/join', path)) return <Join />
  if (match('/pair', path)) return <Pair />
  if ((m = match('/claim/:code', path))) return <Claim pairCode={m.code!} />
  return <Home />
}

registerServiceWorker()
render(
  <>
    <App />
    <UpdatePrompt />
  </>,
  document.getElementById('app')!,
)
