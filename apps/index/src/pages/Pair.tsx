import { IconLoader2 } from '@tabler/icons-preact'
import { useEffect, useState } from 'preact/hooks'
import {
  QrCode,
  boardUrl,
  displayId,
  emitAck,
  loadLayouts,
  lobbySocket,
  useT,
  sitePath,
} from '@sync-board/ui'

/** A screen waiting to become a display: shows a 4-digit code a controller enters. */
export function Pair() {
  const t = useT()
  const [code, setCode] = useState<string | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const socket = lobbySocket()
    let refresh: ReturnType<typeof setTimeout>
    const open = async () => {
      const res = await emitAck<{ pairCode: string; expiresAt: number }>(socket, 'pair:open', {
        displayId,
      })
      if (!res.ok) {
        setFailed(true)
        refresh = setTimeout(open, 3000)
        return
      }
      setFailed(false)
      setCode(res.data.pairCode)
      // Codes expire after 10 minutes: renew a little earlier.
      refresh = setTimeout(open, Math.max(5000, res.data.expiresAt - Date.now() - 30_000))
    }
    const onClaimed = async (p: { roomCode: string; layoutId: string }) => {
      const list = await loadLayouts()
      const layout = list.find((l) => l.id === p.layoutId) ?? list[0]
      if (layout) location.assign(boardUrl(layout, `/r/${p.roomCode}`))
    }
    socket.on('pair:claimed', onClaimed)
    socket.on('connect', open)
    if (socket.connected) void open()
    return () => {
      clearTimeout(refresh)
      socket.off('pair:claimed', onClaimed)
      socket.off('connect', open)
    }
  }, [])

  return (
    <>
      <main class="min-h-dvh grid place-items-center p-6 text-center">
        <div class="flex flex-col items-center gap-6">
          <h1 class="text-2xl opacity-80">{t('room.pairHint')}</h1>
          {code ? (
            <div class="font-mono font-bold tracking-[0.3em] text-[min(22vw,30vh)] leading-none">
              {code}
            </div>
          ) : (
            <IconLoader2 size={96} class="animate-spin opacity-60" />
          )}
          {code && (
            <QrCode
              value={new URL(sitePath(`#/claim/${code}`), location.origin).toString()}
              class="w-40"
            />
          )}
          <p class="opacity-60">{failed ? t('connection.reconnecting') : t('room.pairWaiting')}</p>
        </div>
      </main>
    </>
  )
}
