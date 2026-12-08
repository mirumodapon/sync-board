import { IconArrowBackUp, IconArrowForwardUp } from '@tabler/icons-preact'
import type { HistorySummary } from '@sync-board/core'
import { useT } from '@sync-board/ui'

export function HistoryTab({
  history,
  onUndo,
  onRedo,
}: {
  history: HistorySummary | null
  onUndo: () => void
  onRedo: () => void
}) {
  const t = useT()
  const time = new Intl.DateTimeFormat(t.locale, {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  const entries = history?.entries ?? []
  return (
    <div class="flex flex-col gap-3">
      <div class="flex gap-2">
        <button type="button" class="btn flex-1" disabled={!history?.canUndo} onClick={onUndo}>
          <IconArrowBackUp size={18} />
          {t('common.undo')}
        </button>
        <button type="button" class="btn flex-1" disabled={!history?.canRedo} onClick={onRedo}>
          <IconArrowForwardUp size={18} />
          {t('common.redo')}
        </button>
      </div>
      {entries.length === 0 ? (
        <p class="opacity-60 text-center py-8">{t('room.historyEmpty')}</p>
      ) : (
        <ul class="list bg-base-200 rounded-box">
          {entries.map((e) => (
            <li
              key={e.seq}
              class={`list-row items-center ${e.reverted ? 'opacity-40 line-through' : ''}`}
            >
              <span class="text-xs tabular-nums opacity-60">{time.format(e.at)}</span>
              <span>{e.description ? t.ref(e.description) : e.type}</span>
              <span class="text-xs opacity-60 truncate max-w-24">{e.actorName ?? ''}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
