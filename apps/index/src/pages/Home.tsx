import {
  IconBook,
  IconDeviceTv,
  IconLogin2,
  IconPlugConnectedX,
  IconPlus,
  IconTrash,
  IconWifiOff,
} from '@tabler/icons-preact'
import { useEffect, useState } from 'preact/hooks'
import { SPORT_IDS, getSport } from '@sync-board/core'
import { NamedIcon, forgetRoom, lobbySocket, navigate, recentRooms, useT } from '@sync-board/ui'
import { TopBar } from '../TopBar.tsx'

export function Home() {
  const t = useT()
  const [code, setCode] = useState('')
  const [recent, setRecent] = useState(recentRooms)
  // No server within 3 s (or no network): steer towards solo mode.
  const [unreachable, setUnreachable] = useState(false)
  useEffect(() => {
    const socket = lobbySocket()
    if (socket.connected) return
    const timer = setTimeout(() => setUnreachable(!socket.connected), navigator.onLine ? 3000 : 0)
    const up = () => setUnreachable(false)
    socket.on('connect', up)
    return () => {
      clearTimeout(timer)
      socket.off('connect', up)
    }
  }, [])
  return (
    <>
      <TopBar />
      <main class="mx-auto w-full max-w-2xl p-4 flex flex-col gap-6">
        <header class="text-center py-4">
          <h1 class="text-4xl font-bold">{t('app.name')}</h1>
          <p class="opacity-70">{t('app.tagline')}</p>
        </header>

        {unreachable && (
          <div role="alert" class="alert alert-warning">
            <IconPlugConnectedX size={22} />
            <span>{t('connection.serverUnreachable')}</span>
            <a class="btn btn-sm" href="#/solo">
              {t('connection.useSolo')}
            </a>
          </div>
        )}

        <section class="card bg-base-200">
          <div class="card-body">
            <h2 class="card-title">
              <IconPlus size={22} />
              {t('home.createBoard')}
            </h2>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {SPORT_IDS.map((id) => (
                <a key={id} class="btn btn-lg h-auto py-4 flex-col" href={`#/new/${id}`}>
                  <NamedIcon name={getSport(id)!.icon} size={32} />
                  {t.raw(`${id}.name`)}
                </a>
              ))}
            </div>
          </div>
        </section>

        <section class="card bg-base-200">
          <form
            class="card-body"
            onSubmit={(e) => {
              e.preventDefault()
              const c = code.trim().toUpperCase()
              if (c) navigate(`/r/${c}`)
            }}
          >
            <h2 class="card-title">
              <IconLogin2 size={22} />
              {t('home.joinRoom')}
            </h2>
            <div class="join w-full">
              <input
                class="input input-lg join-item flex-1 uppercase tracking-[0.3em] font-mono"
                maxLength={6}
                autocomplete="off"
                aria-label={t('join.roomCode')}
                placeholder={t('join.roomCode')}
                value={code}
                onInput={(e) => setCode((e.currentTarget as HTMLInputElement).value)}
              />
              <button type="submit" class="btn btn-lg btn-primary join-item">
                {t('join.join')}
              </button>
            </div>
            <a class="btn btn-ghost justify-start" href="#/pair">
              <IconDeviceTv size={20} />
              {t('home.asDisplay')}
            </a>
          </form>
        </section>

        {recent.length > 0 && (
          <section class="flex flex-col gap-2">
            <h2 class="font-semibold opacity-70">{t('home.recent')}</h2>
            {recent.map((r) => (
              <div key={r.code} class="flex items-center gap-2 rounded-box bg-base-200 p-2 pl-4">
                <NamedIcon name={getSport(r.sportId)?.icon} />
                <span class="font-mono tracking-widest">{r.code}</span>
                <span class="opacity-60 text-sm">{t.raw(`${r.sportId}.name`)}</span>
                <span class="flex-1" />
                <a class="btn btn-sm btn-primary" href={`#/r/${r.code}`}>
                  {t('home.continue')}
                </a>
                <button
                  type="button"
                  class="btn btn-sm btn-ghost btn-square"
                  aria-label={t('common.delete')}
                  onClick={() => {
                    forgetRoom(r.code)
                    setRecent(recentRooms())
                  }}
                >
                  <IconTrash size={18} />
                </button>
              </div>
            ))}
          </section>
        )}

        <a class="card bg-base-200 hover:bg-base-300 transition-colors" href="#/solo">
          <div class="card-body flex-row items-center gap-4">
            <IconWifiOff size={28} />
            <div>
              <h2 class="card-title">{t('home.solo')}</h2>
              <p class="opacity-70 text-sm">{t('home.soloHint')}</p>
            </div>
          </div>
        </a>

        <a class="btn btn-ghost" href="/docs/">
          <IconBook size={20} />
          {t('home.docs')}
        </a>
      </main>
    </>
  )
}
