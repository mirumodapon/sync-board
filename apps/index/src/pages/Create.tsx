import { IconArrowLeft, IconLoader2 } from '@tabler/icons-preact'
import { useEffect, useState } from 'preact/hooks'
import { DEFAULT_BOARD_THEME } from '@sync-board/theme'
import {
  DEFAULT_TEAMS,
  getSport,
  type RoomCreateRes,
  type TeamInfo,
  type TeamSide,
} from '@sync-board/core'
import {
  NamedIcon,
  Select,
  appliedLocale,
  clientId,
  createSoloBoard,
  clientName,
  layoutsFor,
  loadLayouts,
  lobbyRequest,
  navigate,
  rememberRoom,
  setToken,
  useT,
  soloBoardHref,
} from '@sync-board/ui'
import { TopBar } from '../TopBar.tsx'
import { TeamsEditor } from './TeamEditor.tsx'

export function Create({ sportId, solo = false }: { sportId: string; solo?: boolean }) {
  const t = useT()
  const sport = getSport(sportId)
  // The preset that matches the sport's defaults (e.g. 7 players), else the first one.
  const [preset, setPreset] = useState(
    (
      sport?.presets?.find((p) =>
        Object.entries(p.options).every(
          ([k, v]) => (sport.defaultOptions as Record<string, unknown>)[k] === v,
        ),
      ) ?? sport?.presets?.[0]
    )?.id ?? '',
  )
  const [layoutId, setLayoutId] = useState(sport?.defaultLayout ?? '')
  const [password, setPassword] = useState('')
  const [teams, setTeams] = useState<Record<TeamSide, TeamInfo>>(DEFAULT_TEAMS)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  useEffect(() => void loadLayouts(), [])
  if (!sport) return <p class="p-6">{t('errors.BAD_REQUEST')}</p>
  const options = {
    ...sport.defaultOptions,
    ...(sport.presets?.find((p) => p.id === preset)?.options ?? {}),
  }
  const available = layoutsFor(sportId)

  const submit = async (e: Event) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    if (solo) {
      const boardId = await createSoloBoard({
        sportId,
        layoutId,
        options,
        ...(sport.teams ? { teams } : {}),
        locale: appliedLocale.value,
        theme: DEFAULT_BOARD_THEME,
      })
      // Straight to the board; its corner icon leads to the control panel. A quick tap can
      // beat layouts.json, and without it there is no board app to open.
      await loadLayouts()
      return location.replace(soloBoardHref(boardId, sportId, layoutId))
    }
    const res = await lobbyRequest<RoomCreateRes>('room:create', {
      sportId,
      options,
      ...(sport.teams ? { teams } : {}),
      locale: appliedLocale.value,
      theme: DEFAULT_BOARD_THEME,
      password: password.trim(),
      clientId,
      ...(clientName.value ? { clientName: clientName.value } : {}),
    })
    setBusy(false)
    if (!res.ok) return setError(t.raw(`errors.${res.error.code}`))
    setToken(res.data.roomCode, res.data.controllerToken)
    rememberRoom({ code: res.data.roomCode, sportId, at: Date.now(), password: res.data.password })
    navigate(`/r/${res.data.roomCode}?created=1&layout=${encodeURIComponent(layoutId)}`, {
      replace: true,
    })
  }

  return (
    <>
      <TopBar>
        <a
          class="btn btn-ghost btn-sm btn-square"
          href={solo ? '#/solo' : '#/'}
          aria-label={t('common.back')}
        >
          <IconArrowLeft size={20} />
        </a>
        <span class="font-semibold truncate">{t(solo ? 'solo.new' : 'create.title')}</span>
      </TopBar>
      <main class="mx-auto w-full max-w-xl p-4">
        <form class="flex flex-col gap-5" onSubmit={submit}>
          <h1 class="flex items-center gap-2 text-2xl font-bold">
            <NamedIcon name={sport.icon} size={28} />
            {t.raw(`${sportId}.name`)}
          </h1>

          {sport.presets && sport.presets.length > 1 && (
            <fieldset class="fieldset">
              <legend class="fieldset-legend">{t('create.choosePreset')}</legend>
              <div class="grid grid-cols-2 gap-2">
                {sport.presets.map((p) => (
                  <label
                    key={p.id}
                    class={`btn h-auto py-3 ${preset === p.id ? 'btn-primary' : ''}`}
                  >
                    <input
                      type="radio"
                      name="preset"
                      class="hidden"
                      checked={preset === p.id}
                      onChange={() => setPreset(p.id)}
                    />
                    {t.ref(p.label)}
                  </label>
                ))}
              </div>
            </fieldset>
          )}

          {available.length > 1 && (
            <fieldset class="fieldset">
              <legend class="fieldset-legend">{t('create.chooseLayout')}</legend>
              <Select
                class="w-full"
                label={t('create.chooseLayout')}
                value={layoutId}
                options={available.map((l) => ({
                  value: l.id,
                  label: l.name[appliedLocale.value],
                }))}
                onChange={setLayoutId}
              />
            </fieldset>
          )}

          {sport.teams && (
            <fieldset class="fieldset">
              <legend class="fieldset-legend">{t('create.teams')}</legend>
              <TeamsEditor
                teams={teams}
                onChange={(side, patch) =>
                  setTeams({ ...teams, [side]: { ...teams[side], ...patch } })
                }
              />
            </fieldset>
          )}

          {!solo && (
            <fieldset class="fieldset">
              <legend class="fieldset-legend">{t('create.password')}</legend>
              <input
                class="input w-full font-mono"
                type="text"
                autocomplete="off"
                maxLength={32}
                placeholder="123456"
                value={password}
                onInput={(e) => setPassword((e.currentTarget as HTMLInputElement).value)}
              />
              <p class="label whitespace-normal">{t('create.passwordHint')}</p>
            </fieldset>
          )}

          {error && (
            <div role="alert" class="alert alert-error">
              {error}
            </div>
          )}

          <button type="submit" class="btn btn-primary btn-lg" disabled={busy}>
            {busy && <IconLoader2 class="animate-spin" />}
            {t(busy ? 'create.creating' : 'create.create')}
          </button>
        </form>
      </main>
    </>
  )
}
