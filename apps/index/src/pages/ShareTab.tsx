import {
  IconCopy,
  IconDeviceTv,
  IconExternalLink,
  IconEye,
  IconPlus,
  IconRefresh,
  IconTrash,
} from '@tabler/icons-preact'
import { useEffect, useState } from 'preact/hooks'
import { getSport, type DisplayInfo, type LayoutMeta } from '@sync-board/core'
import {
  QrCode,
  appliedLocale,
  boardUrl,
  layoutsFor,
  loadLayouts,
  recentRooms,
  route,
  toast,
  useT,
  type SocketTransport,
} from '@sync-board/ui'

async function copy(text: string, done: string) {
  try {
    await navigator.clipboard.writeText(text)
    toast(done, 'success', undefined, 1500)
  } catch {
    prompt('', text)
  }
}

function PairForm({ transport, layouts }: { transport: SocketTransport; layouts: LayoutMeta[] }) {
  const t = useT()
  const [code, setCode] = useState('')
  const [layoutId, setLayoutId] = useState(layouts[0]?.id ?? '')
  const [error, setError] = useState<string | null>(null)
  return (
    <form
      class="flex flex-col gap-2"
      onSubmit={async (e) => {
        e.preventDefault()
        const res = await transport.request('pair:claim', { pairCode: code.trim(), layoutId })
        if (!res.ok) return setError(t.raw(`errors.${res.error.code}`))
        setCode('')
        setError(null)
        toast(t('room.pair'), 'success', undefined, 1500)
      }}
    >
      <p class="text-sm opacity-70">{t('room.enterPairCode')}</p>
      <div class="join w-full">
        <input
          class="input join-item w-28 font-mono text-center tracking-[0.4em]"
          inputMode="numeric"
          maxLength={4}
          pattern="[0-9]{4}"
          aria-label={t('room.pairCode')}
          value={code}
          onInput={(e) => setCode((e.currentTarget as HTMLInputElement).value)}
        />
        {layouts.length > 1 && (
          <select
            class="select join-item flex-1"
            value={layoutId}
            onChange={(e) => setLayoutId((e.currentTarget as HTMLSelectElement).value)}
          >
            {layouts.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name[appliedLocale.value]}
              </option>
            ))}
          </select>
        )}
        <button type="submit" class="btn btn-primary join-item" disabled={code.trim().length !== 4}>
          {t('room.pair')}
        </button>
      </div>
      {error && <div class="text-error text-sm">{error}</div>}
    </form>
  )
}

function DisplayRow({
  d,
  transport,
  layouts,
  canEdit,
}: {
  d: DisplayInfo
  transport: SocketTransport
  layouts: LayoutMeta[]
  canEdit: boolean
}) {
  const t = useT()
  const [name, setName] = useState(d.name)
  useEffect(() => setName(d.name), [d.name])
  return (
    <li class="flex flex-wrap items-center gap-2 rounded-box bg-base-100 p-2">
      <span
        class={`status ${d.online ? 'status-success' : 'status-neutral'}`}
        aria-label={d.online ? t('room.online') : t('connection.offline')}
      />
      <input
        class="input input-sm w-36"
        aria-label={t('room.displayName')}
        value={name}
        disabled={!canEdit}
        onInput={(e) => setName((e.currentTarget as HTMLInputElement).value)}
        onBlur={() =>
          name !== d.name &&
          void transport.request('display:update', {
            displayId: d.displayId,
            name: name.slice(0, 40),
          })
        }
      />
      <select
        class="select select-sm w-auto flex-1"
        aria-label={t('room.layout')}
        value={d.layoutId}
        disabled={!canEdit}
        onChange={(e) =>
          void transport.request('display:update', {
            displayId: d.displayId,
            layoutId: (e.currentTarget as HTMLSelectElement).value,
          })
        }
      >
        {layouts.map((l) => (
          <option key={l.id} value={l.id}>
            {l.name[appliedLocale.value]}
          </option>
        ))}
      </select>
      {canEdit && (
        <>
          <button
            type="button"
            class="btn btn-sm"
            disabled={!d.online}
            onClick={() => void transport.request('display:identify', { displayId: d.displayId })}
          >
            <IconEye size={16} />
            {t('room.identify')}
          </button>
          <button
            type="button"
            class="btn btn-sm btn-ghost btn-square"
            aria-label={t('room.remove')}
            onClick={() => void transport.request('display:remove', { displayId: d.displayId })}
          >
            <IconTrash size={16} />
          </button>
        </>
      )}
    </li>
  )
}

export function ShareTab({ transport, canEdit }: { transport: SocketTransport; canEdit: boolean }) {
  const t = useT()
  const room = transport.room.value
  const code = transport.opts.roomCode
  useEffect(() => void loadLayouts(), [])
  if (!room) return null
  const layouts = layoutsFor(room.sportId)
  const wanted = route.value.query.get('layout') ?? getSport(room.sportId)?.defaultLayout
  const main = layouts.find((l) => l.id === wanted) ?? layouts[0]
  const password = recentRooms().find((r) => r.code === code)?.password
  const controlUrl = new URL(`/#/r/${code}`, location.origin).toString()
  const displayUrl = main ? boardUrl(main, `/r/${code}`, true) : ''

  return (
    <div class="flex flex-col gap-4">
      <section class="card bg-base-200">
        <div class="card-body gap-3">
          <div class="flex flex-wrap items-end gap-6">
            <div>
              <div class="text-sm opacity-70">{t('room.code')}</div>
              <button
                type="button"
                class="font-mono text-4xl font-bold tracking-[0.25em]"
                onClick={() => void copy(code, t('common.copied'))}
              >
                {code}
              </button>
            </div>
            {canEdit && password && (
              <div>
                <div class="text-sm opacity-70">{t('room.password')}</div>
                <button
                  type="button"
                  class="font-mono text-2xl"
                  onClick={() => void copy(password, t('common.copied'))}
                >
                  {password}
                </button>
              </div>
            )}
          </div>
        </div>
      </section>

      <section class="grid sm:grid-cols-2 gap-4">
        {main && (
          <div class="card bg-base-200">
            <div class="card-body items-center text-center gap-3">
              <h3 class="font-semibold">
                <IconDeviceTv size={20} class="inline mr-1" />
                {t('room.openDisplay')}
              </h3>
              <QrCode value={displayUrl} class="w-44" />
              <div class="flex gap-2">
                <a class="btn btn-sm btn-primary" href={displayUrl} target="_blank" rel="noopener">
                  <IconExternalLink size={16} />
                  {t('room.openDisplay')}
                </a>
                <button
                  type="button"
                  class="btn btn-sm"
                  onClick={() => void copy(displayUrl, t('common.copied'))}
                >
                  <IconCopy size={16} />
                  {t('common.copy')}
                </button>
              </div>
            </div>
          </div>
        )}
        <div class="card bg-base-200">
          <div class="card-body items-center text-center gap-3">
            <h3 class="font-semibold">{t('room.inviteController')}</h3>
            <QrCode value={controlUrl} class="w-44" />
            <p class="text-xs opacity-70">{t('room.inviteHint')}</p>
            <button
              type="button"
              class="btn btn-sm"
              onClick={() => void copy(controlUrl, t('common.copied'))}
            >
              <IconCopy size={16} />
              {t('common.copy')}
            </button>
          </div>
        </div>
      </section>

      <section class="card bg-base-200">
        <div class="card-body gap-3">
          <div class="flex items-center justify-between">
            <h3 class="card-title text-base">
              {t('room.displays')} <span class="badge">{room.displays.length}</span>
            </h3>
            {canEdit && room.displays.length > 0 && (
              <button
                type="button"
                class="btn btn-sm btn-ghost"
                onClick={() => void transport.request('display:reload', {})}
              >
                <IconRefresh size={16} />
                {t('room.reloadDisplays')}
              </button>
            )}
          </div>
          {room.displays.length === 0 ? (
            <p class="opacity-60 text-sm">{t('room.noDisplays')}</p>
          ) : (
            <ul class="flex flex-col gap-2">
              {room.displays.map((d) => (
                <DisplayRow
                  key={d.displayId}
                  d={d}
                  transport={transport}
                  layouts={layouts}
                  canEdit={canEdit}
                />
              ))}
            </ul>
          )}
          {canEdit && (
            <details class="collapse collapse-arrow bg-base-100">
              <summary class="collapse-title font-medium">
                <IconPlus size={18} class="inline mr-1" />
                {t('room.addDisplay')}
              </summary>
              <div class="collapse-content">
                <PairForm transport={transport} layouts={layouts} />
              </div>
            </details>
          )}
        </div>
      </section>
    </div>
  )
}
