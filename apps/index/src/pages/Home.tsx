import {
  IconBook,
  IconChevronRight,
  IconDeviceTv,
  IconLogin2,
  IconPlugConnectedX,
  IconWifiOff,
} from '@tabler/icons-preact'
import type { ComponentChildren } from 'preact'
import { useEffect, useState } from 'preact/hooks'
import { SPORT_CATEGORIES, SPORT_IDS, getSport } from '@sync-board/core'
import { STATIC_BUILD, NamedIcon, lobbySocket, recentRooms, useT, sitePath } from '@sync-board/ui'
import { AboutButton } from '../About.tsx'
import { TopBar } from '../TopBar.tsx'

function Entry({
  href,
  icon,
  title,
  hint,
  badge,
}: {
  href: string
  icon: ComponentChildren
  title: string
  hint: string
  badge?: number
}) {
  return (
    <li>
      <a
        href={href}
        class="flex items-center gap-3 rounded-box p-3 hover:bg-base-200 transition-colors"
      >
        <span class="grid place-items-center size-10 rounded-field bg-base-200 shrink-0">
          {icon}
        </span>
        <span class="flex-1 min-w-0">
          <span class="flex items-center gap-2 font-semibold">
            {title}
            {badge ? <span class="badge badge-sm badge-primary">{badge}</span> : null}
          </span>
          <span class="block text-sm opacity-60 truncate">{hint}</span>
        </span>
        <IconChevronRight size={18} class="opacity-40 shrink-0" aria-hidden="true" />
      </a>
    </li>
  )
}

export function Home() {
  const t = useT()
  const recent = recentRooms().length
  // No server within 3 s (or no network): steer towards solo mode.
  const [unreachable, setUnreachable] = useState(false)
  useEffect(() => {
    if (STATIC_BUILD) return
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
  const groups = SPORT_CATEGORIES.map((c) => ({
    id: c,
    sports: SPORT_IDS.filter((id) => getSport(id)!.category === c),
  })).filter((g) => g.sports.length > 0)

  return (
    <>
      <TopBar end={<AboutButton />} />
      <main class="mx-auto w-full max-w-2xl p-4 flex flex-col gap-8">
        <header class="text-center pt-6">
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

        <section class="flex flex-col gap-5" aria-labelledby="create-title">
          <h2 id="create-title" class="text-xl font-bold">
            {t('home.createBoard')}
          </h2>
          {groups.map((g) => (
            <div key={g.id} class="flex flex-col gap-2">
              <h3 class="text-sm font-semibold uppercase tracking-wide opacity-60">
                {t.raw(`home.categories.${g.id}`)}
              </h3>
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {g.sports.map((id) => (
                  <a
                    key={id}
                    class="card bg-base-200 hover:bg-base-300 transition-colors"
                    href={`#/new/${id}`}
                  >
                    <div class="card-body items-center text-center p-4 gap-2">
                      <NamedIcon name={getSport(id)!.icon} size={36} />
                      <span class="font-semibold">{t.raw(`${id}.name`)}</span>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          ))}
        </section>

        <section aria-labelledby="more-title" class="flex flex-col gap-1">
          <h2 id="more-title" class="text-sm font-semibold uppercase tracking-wide opacity-60">
            {t('home.more')}
          </h2>
          <ul class="flex flex-col">
            {!STATIC_BUILD && (
              <>
                <Entry
                  href="#/join"
                  icon={<IconLogin2 size={22} />}
                  title={t('home.joinRoom')}
                  hint={t('home.joinHint')}
                  {...(recent ? { badge: recent } : {})}
                />
                <Entry
                  href="#/pair"
                  icon={<IconDeviceTv size={22} />}
                  title={t('home.asDisplay')}
                  hint={t('home.pairHint')}
                />
              </>
            )}
            <Entry
              href="#/solo"
              icon={<IconWifiOff size={22} />}
              title={t(STATIC_BUILD ? 'home.myBoards' : 'home.solo')}
              hint={t(STATIC_BUILD ? 'home.myBoardsHint' : 'home.soloHint')}
            />
            <Entry
              href={sitePath('docs/')}
              icon={<IconBook size={22} />}
              title={t('home.docs')}
              hint={t('home.docsHint')}
            />
          </ul>
        </section>
      </main>
    </>
  )
}
