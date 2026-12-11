import { useSignal, useSignalEffect } from '@preact/signals'
import { useEffect, useMemo, useRef } from 'preact/hooks'
import type { ComponentType } from 'preact'
import {
  IconArrowsMaximize,
  IconArrowsMinimize,
  IconHome,
  IconHandFinger,
  IconKeyboard,
  IconVolume,
  IconVolume3,
  IconVolumeOff,
} from '@tabler/icons-preact'
import type { BoardState, Cause, LayoutMeta, Translator } from '@sync-board/core'
import { ConnectionBadge } from '../components/ConnectionBadge.tsx'
import { LanguageSwitch } from '../components/LanguageSwitch.tsx'
import { ThemeSwitch } from '../components/ThemeSwitch.tsx'
import { Toasts } from '../components/Toast.tsx'
import { isTouchScreen } from '../components/ShortcutHelp.tsx'
import { UpdatePrompt } from '../components/UpdatePrompt.tsx'
import { appliedLocale, setLocalLocale, useT } from '../i18n.ts'
import { appliedTheme, setLocalTheme } from '../theme.ts'
import type { ClockSource } from '../sync/clock.ts'
import type { Transport } from '../sync/transport.ts'
import { useSignalSound, useTimerAlarm } from './alarm.ts'
import { fullscreenUseful, isFullscreen, keepAwake, toggleFullscreen } from './device.ts'
import { followBoardSettings } from './settings.ts'
import { useLockedPage } from './lock.ts'
import { swipeHandlers, type SwipeFn } from './swipe.ts'
import { audioUnlocked, muted, toggleMute, unlockAudio } from './sound.ts'
import { sitePath } from '../env.ts'

export interface LayoutProps<S = any> {
  state: BoardState<S>
  clock: ClockSource
  t: Translator
  transparent: boolean
  cause: Cause | null
  /** A solo (offline) board, in its own window or a display window. */
  solo: boolean
}
export type LayoutComponent<S = any> = ComponentType<LayoutProps<S>>

export interface BoardShellProps {
  transport: Transport
  meta: LayoutMeta
  Layout: LayoutComponent
  transparent: boolean
  /** Solo boards: swiping a marked number up / down. */
  onSwipe?: SwipeFn
  /** Swipe targets that also take a double tap (their single tap waits a moment). */
  doubleTaps?: readonly string[]
  /** Always-visible corner button(s), e.g. the way to a solo board's control panel. */
  corner?: preact.ComponentChildren
  /** Shown as a button when the connection has been down for a while. */
  onGoSolo?: () => void
  /** Overlay on top of the board (e.g. keyboard help). */
  overlay?: preact.ComponentChildren
  onShowShortcuts?: () => void
}

export function BoardShell({
  transport,
  meta,
  Layout,
  transparent,
  onSwipe,
  doubleTaps,
  corner,
  onGoSolo,
  overlay,
  onShowShortcuts,
}: BoardShellProps) {
  const t = useT()
  const state = transport.state.value
  const status = transport.status.value
  const identify = useSignal(false)
  const closed = useSignal<string | null>(null)
  const chrome = useSignal(true)
  const longOffline = useSignal(false)

  useEffect(() => followBoardSettings(transport.state), [transport])
  useEffect(() => {
    const offs = [
      transport.on('identify', () => {
        identify.value = true
        setTimeout(() => (identify.value = false), 4000)
      }),
      transport.on(
        'closed',
        (p) => (closed.value = t(p.reason === 'expired' ? 'room.expired' : 'room.closed')),
      ),
      transport.on('navigate', ({ layoutId }) => {
        const url = new URL(location.href)
        url.pathname = sitePath(`board-${layoutId}/`)
        location.assign(url.toString())
      }),
    ]
    return () => offs.forEach((off) => off())
  }, [transport])

  useSignalEffect(() => {
    if (transport.status.value === 'online') {
      longOffline.value = false
      return
    }
    const id = setTimeout(() => (longOffline.value = true), 30_000)
    return () => clearTimeout(id)
  })

  // Auto-hide the corner controls after 3 s without pointer movement.
  useEffect(() => {
    let id: ReturnType<typeof setTimeout>
    const show = () => {
      chrome.value = true
      clearTimeout(id)
      id = setTimeout(() => (chrome.value = false), 3000)
    }
    show()
    window.addEventListener('pointermove', show)
    window.addEventListener('pointerdown', show)
    return () => {
      clearTimeout(id)
      window.removeEventListener('pointermove', show)
      window.removeEventListener('pointerdown', show)
    }
  }, [])

  useTimerAlarm(state, transport.clock)
  useSignalSound(state, transport.clock)

  // A board operated by touch: the browser's zoom, scrolling and the like stay out of the way.
  useLockedPage(Boolean(onSwipe))
  const touch = useMemo(isTouchScreen, [])

  // Stable across renders: a re-render between pointer down and up must not lose the swipe.
  const swipeFn = useRef(onSwipe)
  swipeFn.current = onSwipe
  const doubleTapsRef = useRef(doubleTaps)
  doubleTapsRef.current = doubleTaps
  const swipe = useMemo(
    () =>
      onSwipe
        ? swipeHandlers(
            (...a) => swipeFn.current?.(...a),
            (target) => doubleTapsRef.current?.includes(target) ?? false,
          )
        : null,
    [Boolean(onSwipe)],
  )

  // Browsers allow sound and a wake lock only after a user gesture: take the first one, on
  // purpose without going full screen (that stays on the explicit button).
  useEffect(() => {
    const first = () => {
      unlockAudio()
      keepAwake()
    }
    window.addEventListener('pointerdown', first, { once: true })
    window.addEventListener('keydown', first, { once: true })
    return () => {
      window.removeEventListener('pointerdown', first)
      window.removeEventListener('keydown', first)
    }
  }, [])
  const soundLocked =
    !transparent &&
    !audioUnlocked.value &&
    !muted.value &&
    Boolean(state?.settings.sound.value.enabled)

  return (
    <div
      class={`sb-shell flex flex-col w-dvw h-dvh overflow-hidden ${transparent ? 'sb-transparent' : 'bg-board-bg text-board-fg'}`}
    >
      <div
        class={`sb-board relative flex-1 min-h-0 ${onSwipe ? 'sb-swipeable' : ''}`}
        style={{ containerType: 'size' }}
        {...(swipe ?? {})}
      >
        {state ? (
          <Layout
            state={state}
            clock={transport.clock}
            t={t}
            transparent={transparent}
            cause={transport.lastCause.value}
            solo={transport.kind === 'local'}
          />
        ) : (
          <div class="grid h-full place-items-center text-[4cqh] opacity-60">
            {t('common.loading')}
          </div>
        )}

        {!transparent && (
          <div
            class={`absolute top-2 right-2 flex items-center gap-2 text-base-content transition-opacity ${chrome.value || status !== 'online' ? 'opacity-100' : 'opacity-0 pointer-events-none'}`}
          >
            {(status !== 'online' || chrome.value) && transport.kind === 'socket' && (
              <ConnectionBadge status={status} compact={status === 'online'} />
            )}
            {chrome.value && (
              <>
                <LanguageSwitch
                  compact
                  value={appliedLocale.value}
                  onChange={(l) => {
                    setLocalLocale(l, transport.clock.now())
                    appliedLocale.value = l
                  }}
                  label={t('settings.language')}
                />
                <ThemeSwitch
                  compact
                  value={appliedTheme.value}
                  onChange={(id) => {
                    setLocalTheme(id, transport.clock.now())
                    appliedTheme.value = id
                  }}
                  label={t('settings.theme')}
                />
                {onShowShortcuts && (
                  <button
                    type="button"
                    class="btn btn-sm btn-square"
                    onClick={onShowShortcuts}
                    title={t(touch ? 'gestures.title' : 'board.shortcuts')}
                    aria-label={t(touch ? 'gestures.title' : 'board.shortcuts')}
                  >
                    {touch ? <IconHandFinger size={18} /> : <IconKeyboard size={18} />}
                  </button>
                )}
                {/* First tap unlocks audio (browsers require it); then it mutes this device. */}
                <button
                  type="button"
                  class={`btn btn-sm btn-square ${muted.value ? 'btn-active' : ''}`}
                  title={
                    !audioUnlocked.value && !muted.value
                      ? t('board.tapToStart')
                      : t(muted.value ? 'board.unmute' : 'board.mute')
                  }
                  aria-pressed={audioUnlocked.value || muted.value ? muted.value : undefined}
                  onClick={() =>
                    audioUnlocked.value || muted.value ? toggleMute() : unlockAudio()
                  }
                >
                  {muted.value ? (
                    <IconVolume3 size={18} />
                  ) : audioUnlocked.value ? (
                    <IconVolume size={18} />
                  ) : (
                    <IconVolumeOff size={18} class="text-warning" />
                  )}
                </button>
                {fullscreenUseful(Boolean(onSwipe)) && (
                  <button
                    type="button"
                    class="btn btn-sm btn-square"
                    onClick={() => void toggleFullscreen(Boolean(onSwipe))}
                    title={t('common.fullscreen')}
                    aria-label={t('common.fullscreen')}
                  >
                    {isFullscreen.value ? (
                      <IconArrowsMinimize size={18} />
                    ) : (
                      <IconArrowsMaximize size={18} />
                    )}
                  </button>
                )}
              </>
            )}
          </div>
        )}

        {longOffline.value && onGoSolo && (
          <div class="absolute bottom-4 inset-x-0 flex justify-center">
            <div class="alert alert-warning w-auto shadow-lg">
              <span>{t('connection.serverUnreachable')}</span>
              <button type="button" class="btn btn-sm" onClick={onGoSolo}>
                {t('connection.continueSolo')}
              </button>
            </div>
          </div>
        )}

        {identify.value && (
          <div class="absolute inset-0 grid place-items-center bg-primary/80 text-primary-content text-[12cqh] font-bold animate-pulse">
            {meta.name[appliedLocale.value]}
          </div>
        )}

        {closed.value && (
          <div class="absolute inset-0 grid place-items-center bg-base-100/95 text-base-content">
            <div class="flex flex-col items-center gap-4 text-2xl">
              {closed.value}
              <a class="btn btn-primary" href={sitePath('')}>
                <IconHome size={20} />
                Sync Board
              </a>
            </div>
          </div>
        )}

        {soundLocked && (
          <button
            type="button"
            class="sb-sound-hint absolute bottom-3 left-3 btn btn-sm gap-2 opacity-80"
            onClick={unlockAudio}
          >
            <IconVolumeOff size={18} class="text-warning" />
            {t('board.tapToStart')}
          </button>
        )}
        {corner && <div class="sb-corner absolute bottom-3 right-3 flex gap-2">{corner}</div>}
        {overlay}
      </div>
      <Toasts />
      <UpdatePrompt />
    </div>
  )
}
