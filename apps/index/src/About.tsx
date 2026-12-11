import { useEffect, useState } from 'preact/hooks'
import { IconInfoCircle, IconRefresh } from '@tabler/icons-preact'
import {
  APP_BUILD,
  APP_VERSION,
  appliedLocale,
  checkForUpdate,
  loadChangelog,
  updateReady,
  useT,
  type Release,
  type UpdateStatus,
} from '@sync-board/ui'

type Check = { status: UpdateStatus | 'idle' | 'checking'; version?: string }

function Changes({ release }: { release: Release }) {
  const t = useT()
  const group = (key: 'about.features' | 'about.fixes', list: Release['features']) =>
    list.length > 0 && (
      <div>
        <div class="text-xs font-semibold opacity-60 mt-1">{t(key)}</div>
        <ul class="list-disc ps-5 text-sm leading-snug">
          {list.map((e, i) => (
            <li key={i}>
              {e.scope && (
                <span class="badge badge-ghost badge-xs me-1 align-middle">{e.scope}</span>
              )}
              {e.text}
            </li>
          ))}
        </ul>
      </div>
    )
  return (
    <li class="flex flex-col gap-0.5">
      <div class="flex items-baseline gap-2">
        <span class="font-bold">{release.version}</span>
        <span class="text-xs opacity-60">{release.date}</span>
      </div>
      {group('about.features', release.features)}
      {group('about.fixes', release.fixes)}
      {!release.features.length && !release.fixes.length && (
        <div class="text-sm opacity-60">{t('about.maintenance')}</div>
      )}
    </li>
  )
}

/** Version, update check and the latest changes. */
function AboutDialog({ onClose }: { onClose: () => void }) {
  const t = useT()
  const [check, setCheck] = useState<Check>({ status: 'idle' })
  const [releases, setReleases] = useState<Release[] | null | 'error'>(null)
  useEffect(() => {
    loadChangelog().then(setReleases, () => setReleases('error'))
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])
  const run = async () => {
    setCheck({ status: 'checking' })
    const r = await checkForUpdate()
    setCheck({ status: r.status, ...(r.latest ? { version: r.latest.version } : {}) })
  }
  const built =
    APP_BUILD === 'dev'
      ? t('about.devBuild')
      : t('about.built', {
          date: new Date(APP_BUILD).toLocaleString(appliedLocale.value, {
            dateStyle: 'medium',
            timeStyle: 'short',
          }),
        })
  const s = check.status
  return (
    <div
      class="modal modal-open"
      role="dialog"
      aria-modal="true"
      aria-labelledby="about-title"
      onClick={onClose}
    >
      <div
        class="modal-box flex flex-col gap-4 max-h-[calc(100dvh-2rem)] text-base-content"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="about-title" class="font-bold text-lg">
          {t('about.title')}
        </h3>

        <section class="flex flex-col gap-2 rounded-box bg-base-200 p-3">
          <div class="flex flex-wrap items-baseline gap-x-3">
            <span class="font-semibold" data-testid="app-version">
              {t('about.version', { version: APP_VERSION })}
            </span>
            <span class="text-xs opacity-60">{built}</span>
          </div>
          <div class="flex flex-wrap items-center gap-2">
            <button
              type="button"
              class="btn btn-sm"
              disabled={s === 'checking'}
              onClick={() => void run()}
            >
              {s === 'checking' ? (
                <span class="loading loading-spinner loading-xs" />
              ) : (
                <IconRefresh size={16} />
              )}
              {t(s === 'checking' ? 'about.checking' : 'about.check')}
            </button>
            <span role="status" class="text-sm">
              {s === 'latest' && t('about.latest')}
              {s === 'offline' && <span class="text-warning">{t('about.offline')}</span>}
              {(s === 'ready' || s === 'reload') &&
                t('about.available', { version: check.version ?? '' })}
            </span>
            {s === 'ready' && updateReady.value && (
              <button type="button" class="btn btn-sm btn-primary" onClick={updateReady.value}>
                {t('about.update')}
              </button>
            )}
            {s === 'reload' && (
              <button
                type="button"
                class="btn btn-sm btn-primary"
                onClick={() => location.reload()}
              >
                {t('about.reload')}
              </button>
            )}
          </div>
        </section>

        <section class="flex flex-col gap-2 min-h-0">
          <div class="flex items-baseline justify-between gap-2">
            <h4 class="font-semibold">{t('about.changelog')}</h4>
            {Array.isArray(releases) && (
              <span class="text-xs opacity-60">
                {t('about.changelogNote', { n: releases.length })}
              </span>
            )}
          </div>
          <div class="overflow-y-auto min-h-0 pe-1">
            {releases === null && <span class="loading loading-dots loading-sm" />}
            {releases === 'error' && (
              <span class="text-sm text-warning">{t('about.loadFailed')}</span>
            )}
            {Array.isArray(releases) && (
              <ol class="flex flex-col gap-3">
                {releases.map((r) => (
                  <Changes key={r.version} release={r} />
                ))}
              </ol>
            )}
          </div>
        </section>

        <div class="modal-action mt-0">
          <button type="button" class="btn" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  )
}

/** The (i) button on the home page. */
export function AboutButton() {
  const t = useT()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        class="btn btn-sm btn-ghost btn-square"
        aria-label={t('about.open')}
        title={t('about.open')}
        onClick={() => setOpen(true)}
      >
        <IconInfoCircle size={20} />
      </button>
      {open && <AboutDialog onClose={() => setOpen(false)} />}
    </>
  )
}
