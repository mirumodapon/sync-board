import { IconHistory, IconLogin2, IconTrash } from '@tabler/icons-preact'
import { useState } from 'preact/hooks'
import { getSport } from '@sync-board/core'
import { NamedIcon, forgetRoom, navigate, recentRooms, useT } from '@sync-board/ui'
import { TopBar } from '../TopBar.tsx'

/** Join a room by code, or go back to one of the recent rooms. */
export function Join() {
  const t = useT()
  const [code, setCode] = useState('')
  const [recent, setRecent] = useState(recentRooms)
  return (
    <>
      <TopBar />
      <main class="mx-auto w-full max-w-2xl p-4 flex flex-col gap-6">
        <section class="card bg-base-200">
          <form
            class="card-body"
            onSubmit={(e) => {
              e.preventDefault()
              const c = code.trim().toUpperCase()
              if (c) navigate(`/r/${c}`)
            }}
          >
            <h1 class="card-title">
              <IconLogin2 size={22} />
              {t('home.joinRoom')}
            </h1>
            <div class="join w-full">
              <input
                class="input input-lg join-item flex-1 uppercase tracking-[0.3em] font-mono"
                maxLength={6}
                autocomplete="off"
                autofocus
                aria-label={t('join.roomCode')}
                placeholder={t('join.roomCode')}
                value={code}
                onInput={(e) => setCode((e.currentTarget as HTMLInputElement).value)}
              />
              <button type="submit" class="btn btn-lg btn-primary join-item">
                {t('join.join')}
              </button>
            </div>
          </form>
        </section>

        <section class="flex flex-col gap-2">
          <h2 class="flex items-center gap-2 font-semibold opacity-70">
            <IconHistory size={20} />
            {t('home.recent')}
          </h2>
          {recent.length === 0 ? (
            <p class="opacity-60 text-center py-6">{t('home.noRecent')}</p>
          ) : (
            recent.map((r) => (
              <div key={r.code} class="flex items-center gap-2 rounded-box bg-base-200 p-2 pl-4">
                <NamedIcon name={getSport(r.sportId)?.icon} />
                <span class="font-mono tracking-widest">{r.code}</span>
                <span class="opacity-60 text-sm truncate">{t.raw(`${r.sportId}.name`)}</span>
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
            ))
          )}
        </section>
      </main>
    </>
  )
}
