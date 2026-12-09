import {
  IconAdjustmentsHorizontal,
  IconArrowLeft,
  IconPlayerPlay,
  IconTrash,
} from '@tabler/icons-preact'
import { useEffect, useState } from 'preact/hooks'
import { PROTOCOL_VERSION, SPORT_IDS, getSport } from '@sync-board/core'
import {
  NamedIcon,
  Toasts,
  confirmDialog,
  layouts,
  loadLayouts,
  soloBoardHref,
  soloStore,
  useT,
  type SoloBoardRecord,
} from '@sync-board/ui'
import { TopBar } from '../TopBar.tsx'

export function SoloList() {
  const t = useT()
  const [boards, setBoards] = useState<SoloBoardRecord[] | null>(null)
  const refresh = () => void soloStore.list().then(setBoards, () => setBoards([]))
  useEffect(refresh, [])
  useEffect(() => void loadLayouts(), [])
  void layouts.value // re-render once layouts are known
  const when = new Intl.DateTimeFormat(t.locale, { dateStyle: 'medium', timeStyle: 'short' })
  return (
    <>
      <TopBar>
        <a class="btn btn-ghost btn-sm btn-square" href="#/" aria-label={t('common.back')}>
          <IconArrowLeft size={20} />
        </a>
        <span class="font-semibold truncate">{t('solo.title')}</span>
      </TopBar>
      <main class="mx-auto w-full max-w-2xl p-4 flex flex-col gap-6">
        <p class="opacity-70">{t('home.soloHint')}</p>
        <section class="card bg-base-200">
          <div class="card-body">
            <h2 class="card-title">{t('solo.new')}</h2>
            <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {SPORT_IDS.map((id) => (
                <a key={id} class="btn btn-lg h-auto py-4 flex-col" href={`#/solo/new/${id}`}>
                  <NamedIcon name={getSport(id)!.icon} size={32} />
                  {t.raw(`${id}.name`)}
                </a>
              ))}
            </div>
          </div>
        </section>
        <section class="flex flex-col gap-2">
          <h2 class="font-semibold opacity-70">{t('solo.boards')}</h2>
          {boards?.length === 0 && <p class="opacity-60">{t('solo.none')}</p>}
          {boards?.map((b) => (
            <div key={b.boardId} class="flex items-center gap-3 rounded-box bg-base-200 p-2 pl-4">
              <NamedIcon name={getSport(b.sportId)?.icon} />
              <div class="flex-1 min-w-0">
                <div class="font-semibold truncate">{b.title || t.raw(`${b.sportId}.name`)}</div>
                <div class="text-xs opacity-60">
                  {t('solo.lastUpdated', { time: when.format(b.updatedAt) })}
                </div>
              </div>
              <a
                class="btn btn-sm btn-primary"
                href={soloBoardHref(b.boardId, b.sportId, b.layoutId)}
              >
                <IconPlayerPlay size={16} />
                {t('solo.continue')}
              </a>
              <a
                class="btn btn-sm btn-ghost btn-square"
                href={`#/solo/${b.boardId}`}
                aria-label={t('board.panel')}
                title={t('board.panel')}
              >
                <IconAdjustmentsHorizontal size={18} />
              </a>
              <button
                type="button"
                class="btn btn-sm btn-ghost btn-square"
                aria-label={t('common.delete')}
                onClick={async () => {
                  if (
                    !(await confirmDialog({
                      title: t('common.delete'),
                      message: b.title || t.raw(`${b.sportId}.name`),
                      danger: true,
                    }))
                  )
                    return
                  await soloStore.remove(b.boardId)
                  const channel = new BroadcastChannel(`sb:solo:${b.boardId}`)
                  channel.postMessage({ v: PROTOCOL_VERSION, type: 'deleted' })
                  channel.close()
                  refresh()
                }}
              >
                <IconTrash size={18} />
              </button>
            </div>
          ))}
        </section>
      </main>
      <Toasts />
    </>
  )
}
