import { IconKey, IconLoader2 } from '@tabler/icons-preact'
import { useState } from 'preact/hooks'
import { clientId, lobbyRequest, rememberRoom, useT, type SocketTransport } from '@sync-board/ui'

/** Exchanges the control password for a controller token, then re-joins as controller. */
export function AuthCard({ transport, sportId }: { transport: SocketTransport; sportId: string }) {
  const t = useT()
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const code = transport.opts.roomCode
  return (
    <form
      class="card bg-base-200"
      onSubmit={async (e) => {
        e.preventDefault()
        setBusy(true)
        setError(null)
        const res = await lobbyRequest<{ controllerToken: string }>('room:auth', {
          roomCode: code,
          password: password.trim(),
          clientId,
        })
        setBusy(false)
        if (!res.ok) return setError(t.raw(`errors.${res.error.code}`))
        rememberRoom({ code, sportId, at: Date.now(), password: password.trim() })
        await transport.upgrade(res.data.controllerToken)
      }}
    >
      <div class="card-body gap-3">
        <h2 class="card-title">
          <IconKey size={22} />
          {t('room.needPassword')}
        </h2>
        <div class="join w-full">
          <input
            class="input input-lg join-item flex-1 font-mono"
            autocomplete="off"
            inputMode="text"
            aria-label={t('join.password')}
            placeholder={t('join.password')}
            value={password}
            onInput={(e) => setPassword((e.currentTarget as HTMLInputElement).value)}
          />
          <button
            type="submit"
            class="btn btn-lg btn-primary join-item"
            disabled={busy || !password.trim()}
          >
            {busy && <IconLoader2 class="animate-spin" />}
            {t('join.asController')}
          </button>
        </div>
        {error && (
          <div role="alert" class="alert alert-error">
            {error}
          </div>
        )}
      </div>
    </form>
  )
}
