import { render } from 'preact'
import { useEffect, useMemo, useState } from 'preact/hooks'
import { DEFAULT_BOARD_THEME } from '@sync-board/theme'
import {
  BoardEngine,
  getSport,
  uuid,
  type Dict,
  type LayoutMeta,
  type Locale,
} from '@sync-board/core'
import { appliedLocale, extraMessages, useT } from '../i18n.ts'
import { displayId } from '../prefs.ts'
import { match, navigate, route } from '../router.ts'
import { STATIC_BUILD } from '../env.ts'
import { registerServiceWorker } from '../pwa.ts'
import { createSoloBoard } from '../solo/local-transport.ts'
import { SoloBoard } from '../solo/SoloBoard.tsx'
import { EngineTransport } from '../sync/engine-transport.ts'
import { SocketTransport } from '../sync/socket-transport.ts'
import type { Transport } from '../sync/transport.ts'
import { appliedTheme, startThemeSync } from '../theme.ts'
import { BoardShell, type LayoutComponent } from './BoardShell.tsx'
import { sitePath } from '../env.ts'

export interface BoardAppOptions {
  meta: LayoutMeta
  Layout: LayoutComponent
  /** Layout-specific strings, merged over the shared dictionaries. */
  messages?: Partial<Record<Locale, Dict>>
}

function OnlineBoard({
  code,
  opts,
  transparent,
}: {
  code: string
  opts: BoardAppOptions
  transparent: boolean
}) {
  const transport = useMemo(
    () => new SocketTransport({ roomCode: code, displayId, layoutId: opts.meta.id }),
    [code],
  )
  useEffect(() => () => transport.close(), [transport])
  // After 30 s without the server, the shell offers to continue here, offline.
  const goSolo = async () => {
    const state = transport.state.value
    if (!state) return
    const boardId = await createSoloBoard({
      sportId: state.sportId,
      layoutId: opts.meta.id,
      locale: state.settings.locale.value,
      theme: state.settings.theme.value,
      fromState: state,
    })
    navigate(`/solo/${boardId}`, { replace: true })
  }
  return (
    <BoardShell
      transport={transport}
      meta={opts.meta}
      Layout={opts.Layout}
      transparent={transparent}
      onGoSolo={() => void goSolo()}
    />
  )
}

function PreviewBoard({ opts, transparent }: { opts: BoardAppOptions; transparent: boolean }) {
  const transport = useMemo<Transport>(() => {
    const engine = BoardEngine.create({
      boardId: uuid(),
      sportId: opts.meta.sportId,
      locale: appliedLocale.value,
      theme: appliedTheme.value,
      at: Date.now(),
    })
    return new EngineTransport(engine)
  }, [])
  return (
    <BoardShell
      transport={transport}
      meta={opts.meta}
      Layout={opts.Layout}
      transparent={transparent}
    />
  )
}

function Landing({ meta }: { meta: LayoutMeta }) {
  const t = useT()
  const [code, setCode] = useState('')
  if (STATIC_BUILD)
    return (
      <main class="min-h-dvh grid place-items-center bg-base-100 text-base-content p-6">
        <div class="card bg-base-200 w-full max-w-sm">
          <div class="card-body gap-4 items-center text-center">
            <h1 class="card-title">{meta.name[appliedLocale.value]}</h1>
            <a class="btn btn-primary" href={sitePath('#/solo')}>
              {t('home.myBoards')}
            </a>
          </div>
        </div>
      </main>
    )
  return (
    <main class="min-h-dvh grid place-items-center bg-base-100 text-base-content p-6">
      <form
        class="card bg-base-200 w-full max-w-sm"
        onSubmit={(e) => {
          e.preventDefault()
          if (code.trim()) location.hash = `#/r/${code.trim().toUpperCase()}`
        }}
      >
        <div class="card-body gap-4">
          <h1 class="card-title">{meta.name[appliedLocale.value]}</h1>
          <label class="floating-label">
            <span>{t('join.roomCode')}</span>
            <input
              class="input input-lg w-full uppercase tracking-widest font-mono"
              maxLength={6}
              value={code}
              placeholder={t('join.roomCode')}
              onInput={(e) => setCode((e.currentTarget as HTMLInputElement).value)}
            />
          </label>
          <button type="submit" class="btn btn-primary">
            {t('join.join')}
          </button>
          <a class="btn btn-ghost" href={sitePath('#/pair')}>
            {t('home.asDisplay')}
          </a>
          <a class="link text-sm" href="#/preview">
            preview
          </a>
        </div>
      </form>
    </main>
  )
}

function App({ opts }: { opts: BoardAppOptions }) {
  const { path, query } = route.value
  const transparent = query.get('transparent') === '1' && opts.meta.supportsTransparent
  let m: Record<string, string> | null
  if (!STATIC_BUILD && (m = match('/r/:code', path)))
    return <OnlineBoard key={m.code} code={m.code!} opts={opts} transparent={transparent} />
  if ((m = match('/solo/:id', path)))
    return (
      <SoloBoard
        key={m.id}
        boardId={m.id!}
        display={query.get('display') === '1'}
        meta={opts.meta}
        Layout={opts.Layout}
        transparent={transparent}
      />
    )
  if (match('/preview', path)) return <PreviewBoard opts={opts} transparent={transparent} />
  return <Landing meta={opts.meta} />
}

/** Entry point of every board app: `mountBoardApp({ meta, Layout })`. */
export function mountBoardApp(opts: BoardAppOptions) {
  if (!getSport(opts.meta.sportId)) throw new Error(`unknown sport ${opts.meta.sportId}`)
  startThemeSync(DEFAULT_BOARD_THEME, { ignoreSystem: true })
  registerServiceWorker()
  if (opts.messages) extraMessages.value = opts.messages
  if (route.value.query.get('transparent') === '1')
    document.documentElement.classList.add('sb-transparent-root')
  render(<App opts={opts} />, document.getElementById('app')!)
}
