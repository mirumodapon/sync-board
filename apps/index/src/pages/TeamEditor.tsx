import { useEffect, useState } from 'preact/hooks'
import type { TeamInfo, TeamSide } from '@sync-board/core'
import { useT } from '@sync-board/ui'

/** Rough perceptual distance between two #rrggbb colours (0..~441). */
function distance(a: string, b: string): number {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16))
  const [x, y] = [p(a), p(b)]
  return Math.hypot(...x.map((v, i) => v - y[i]!))
}

export function TeamFields({
  side,
  value,
  onChange,
}: {
  side: TeamSide
  value: TeamInfo
  onChange: (patch: Partial<TeamInfo>) => void
}) {
  const t = useT()
  const [name, setName] = useState(value.name)
  const [short, setShort] = useState(value.shortName)
  useEffect(() => setName(value.name), [value.name])
  useEffect(() => setShort(value.shortName), [value.shortName])
  const fallback = t(side === 'home' ? 'common.home' : 'common.away')
  return (
    <div class="flex items-center gap-2">
      <input
        type="color"
        class="size-10 shrink-0 cursor-pointer rounded-field border border-base-300 bg-transparent"
        aria-label={`${fallback} ${t('team.color')}`}
        value={value.color}
        onChange={(e) => onChange({ color: (e.currentTarget as HTMLInputElement).value })}
      />
      <input
        class="input flex-1 min-w-0"
        maxLength={32}
        placeholder={fallback}
        aria-label={`${fallback} ${t('team.name')}`}
        value={name}
        onInput={(e) => setName((e.currentTarget as HTMLInputElement).value)}
        onBlur={() => name !== value.name && onChange({ name: name.trim() })}
      />
      <input
        class="input w-20 uppercase"
        maxLength={4}
        placeholder={t('team.shortName')}
        aria-label={`${fallback} ${t('team.shortName')}`}
        value={short}
        onInput={(e) => setShort((e.currentTarget as HTMLInputElement).value)}
        onBlur={() =>
          short !== value.shortName && onChange({ shortName: short.trim().toUpperCase() })
        }
      />
    </div>
  )
}

export function TeamsEditor({
  teams,
  onChange,
}: {
  teams: Record<TeamSide, TeamInfo>
  onChange: (side: TeamSide, patch: Partial<TeamInfo>) => void
}) {
  const t = useT()
  const similar = distance(teams.home.color, teams.away.color) < 80
  return (
    <div class="flex flex-col gap-2">
      <TeamFields side="home" value={teams.home} onChange={(p) => onChange('home', p)} />
      <TeamFields side="away" value={teams.away} onChange={(p) => onChange('away', p)} />
      {similar && <p class="text-warning text-sm">{t('team.similarColors')}</p>}
    </div>
  )
}
