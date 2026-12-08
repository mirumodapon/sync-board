import { IconRefresh } from '@tabler/icons-preact'
import { useState } from 'preact/hooks'
import { useT } from '../i18n.ts'
import { updateReady } from '../pwa.ts'

/** "A new version is available" with Update / Later; shown once a new service worker waits. */
export function UpdatePrompt() {
  const t = useT()
  const [later, setLater] = useState(false)
  const apply = updateReady.value
  if (!apply || later) return null
  return (
    <div class="toast toast-bottom toast-center z-[70]">
      <div role="status" class="alert shadow-lg text-base-content">
        <IconRefresh size={20} />
        <span>{t('board.updateAvailable')}</span>
        <button type="button" class="btn btn-sm btn-ghost" onClick={() => setLater(true)}>
          {t('board.later')}
        </button>
        <button type="button" class="btn btn-sm btn-primary" onClick={apply}>
          {t('board.update')}
        </button>
      </div>
    </div>
  )
}
