import { IconDoorExit, IconKey } from '@tabler/icons-preact'
import { useState } from 'preact/hooks'
import { themes } from '@sync-board/theme'
import { LOCALES, type ActionInput, type BoardState, type Locale } from '@sync-board/core'
import {
  clientName,
  forgetRoom,
  navigate,
  rememberRoom,
  setClientName,
  setToken,
  toast,
  useT,
  type Transport,
} from '@sync-board/ui'

import { TeamsEditor } from './TeamEditor.tsx'

const LOCALE_NAMES: Record<Locale, string> = { 'zh-TW': '繁體中文', en: 'English' }

export function SettingsTab({
  state,
  transport,
  roomCode,
  run,
  isOwner,
  canEdit,
}: {
  state: BoardState
  transport: Transport
  /** Online rooms only: enables password change and closing the room. */
  roomCode?: string
  run: (a: ActionInput | null) => void
  isOwner: boolean
  canEdit: boolean
}) {
  const t = useT()
  const s = state.settings
  const set = (key: string, value: unknown) =>
    run({ type: 'settings.set', payload: { key, value } })
  const [pw, setPw] = useState('')
  const [name, setName] = useState(clientName.value)
  const code = roomCode ?? ''

  return (
    <div class="flex flex-col gap-4">
      <fieldset class="fieldset bg-base-200 rounded-box p-4">
        <legend class="fieldset-legend">{t('settings.thisDevice')}</legend>
        <label class="label">{t('settings.name')}</label>
        <input
          class="input w-full"
          maxLength={40}
          value={name}
          onInput={(e) => setName((e.currentTarget as HTMLInputElement).value)}
          onBlur={() => setClientName(name.trim())}
        />
      </fieldset>

      {state.teams && (
        <fieldset class="fieldset bg-base-200 rounded-box p-4" disabled={!canEdit}>
          <legend class="fieldset-legend">{t('settings.teams')}</legend>
          <TeamsEditor
            teams={state.teams}
            onChange={(side, patch) => run({ type: 'team.update', payload: { side, patch } })}
          />
        </fieldset>
      )}

      <fieldset class="fieldset bg-base-200 rounded-box p-4 gap-3" disabled={!canEdit}>
        <legend class="fieldset-legend">{t('settings.displays')}</legend>
        <label class="select w-full">
          <span class="label">{t('settings.language')}</span>
          <select
            value={s.locale.value}
            onChange={(e) => set('locale', (e.currentTarget as HTMLSelectElement).value)}
          >
            {LOCALES.map((l) => (
              <option key={l} value={l}>
                {LOCALE_NAMES[l]}
              </option>
            ))}
          </select>
        </label>
        <label class="select w-full">
          <span class="label">{t('settings.theme')}</span>
          <select
            value={s.theme.value}
            onChange={(e) => set('theme', (e.currentTarget as HTMLSelectElement).value)}
          >
            {themes.map((th) => (
              <option key={th.id} value={th.id}>
                {th.name}
              </option>
            ))}
          </select>
        </label>
        <label class="flex items-center justify-between">
          <span>{t('settings.sound')}</span>
          <input
            type="checkbox"
            class="toggle toggle-primary"
            checked={s.sound.value.enabled}
            onChange={(e) =>
              set('sound', {
                ...s.sound.value,
                enabled: (e.currentTarget as HTMLInputElement).checked,
              })
            }
          />
        </label>
        <label class="flex items-center gap-3">
          <span class="w-20">{t('settings.volume')}</span>
          <input
            type="range"
            class="range range-sm flex-1"
            min={0}
            max={1}
            step={0.1}
            value={s.sound.value.volume}
            onChange={(e) =>
              set('sound', {
                ...s.sound.value,
                volume: Number((e.currentTarget as HTMLInputElement).value),
              })
            }
          />
        </label>
        <label class="flex items-center gap-3">
          <span class="w-20">{t('settings.fontScale')}</span>
          <input
            type="range"
            class="range range-sm flex-1"
            min={0.5}
            max={1.5}
            step={0.05}
            value={s.appearance.value.fontScale}
            onChange={(e) =>
              set('appearance', {
                ...s.appearance.value,
                fontScale: Number((e.currentTarget as HTMLInputElement).value),
              })
            }
          />
          <span class="w-12 text-right tabular-nums">
            {Math.round(s.appearance.value.fontScale * 100)}%
          </span>
        </label>
        <label class="select w-full">
          <span class="label">{t('settings.digits')}</span>
          <select
            value={s.appearance.value.digits}
            onChange={(e) =>
              set('appearance', {
                ...s.appearance.value,
                digits: (e.currentTarget as HTMLSelectElement).value,
              })
            }
          >
            <option value="barlow">{t('settings.digitsBarlow')}</option>
            <option value="dseg7">{t('settings.digitsDseg7')}</option>
          </select>
        </label>
        <label class="flex items-center justify-between">
          <span>{t('settings.highContrast')}</span>
          <input
            type="checkbox"
            class="toggle toggle-primary"
            checked={s.appearance.value.highContrast}
            onChange={(e) =>
              set('appearance', {
                ...s.appearance.value,
                highContrast: (e.currentTarget as HTMLInputElement).checked,
              })
            }
          />
        </label>
      </fieldset>

      {isOwner && roomCode && (
        <fieldset class="fieldset bg-base-200 rounded-box p-4 gap-3">
          <legend class="fieldset-legend">{t('settings.room')}</legend>
          <form
            class="flex flex-col gap-2"
            onSubmit={async (e) => {
              e.preventDefault()
              const res = await transport.request<{ controllerToken: string }>('room:setPassword', {
                password: pw.trim(),
              })
              if (!res.ok) return toast(t.raw(`errors.${res.error.code}`), 'error')
              setToken(code, res.data.controllerToken)
              rememberRoom({ code, sportId: state.sportId, at: Date.now(), password: pw.trim() })
              setPw('')
              toast(t('room.changePassword'), 'success', undefined, 1500)
            }}
          >
            <div class="join w-full">
              <input
                class="input join-item flex-1 font-mono"
                autocomplete="new-password"
                minLength={4}
                maxLength={32}
                placeholder={t('room.changePassword')}
                value={pw}
                onInput={(e) => setPw((e.currentTarget as HTMLInputElement).value)}
              />
              <button type="submit" class="btn join-item" disabled={pw.trim().length < 4}>
                <IconKey size={18} />
                {t('common.save')}
              </button>
            </div>
            <p class="label whitespace-normal">{t('room.changePasswordHint')}</p>
          </form>
          <button
            type="button"
            class="btn btn-error btn-outline"
            onClick={async () => {
              if (!confirm(t('room.closeRoom'))) return
              const res = await transport.request('room:close', {})
              if (!res.ok) return toast(t.raw(`errors.${res.error.code}`), 'error')
              forgetRoom(code)
              navigate('/', { replace: true })
            }}
          >
            <IconDoorExit size={18} />
            {t('room.closeRoom')}
          </button>
        </fieldset>
      )}
    </div>
  )
}
