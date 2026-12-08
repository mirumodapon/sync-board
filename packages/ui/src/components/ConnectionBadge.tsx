import { IconPlugConnectedX, IconWifi, IconLoader2 } from '@tabler/icons-preact'
import { useT } from '../i18n.ts'
import type { ConnectionStatus } from '../sync/transport.ts'

export function ConnectionBadge({
  status,
  compact = false,
}: {
  status: ConnectionStatus
  compact?: boolean
}) {
  const t = useT()
  if (status === 'online')
    return compact ? (
      <IconWifi size={18} class="text-success" aria-label={t('connection.online')} />
    ) : (
      <span class="badge badge-success badge-sm gap-1">
        <IconWifi size={14} />
        {t('connection.online')}
      </span>
    )
  const offline = status === 'offline'
  return (
    <span class={`badge ${offline ? 'badge-error' : 'badge-warning'} gap-1`}>
      {offline ? <IconPlugConnectedX size={14} /> : <IconLoader2 size={14} class="animate-spin" />}
      {t(
        offline
          ? 'connection.offline'
          : status === 'connecting'
            ? 'connection.connecting'
            : 'connection.reconnecting',
      )}
    </span>
  )
}
