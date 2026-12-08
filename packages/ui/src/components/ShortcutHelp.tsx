import type { ShortcutDef } from '@sync-board/core'
import { useT } from '../i18n.ts'
import { APP_SHORTCUTS, prettyKey } from '../controls/shortcuts.ts'

/** One row per label; defs sharing a label (home / away keys) are merged. */
function rows(defs: ShortcutDef[]): ShortcutDef[] {
  const byLabel = new Map<string, ShortcutDef>()
  for (const d of defs) {
    const id = JSON.stringify(d.label)
    const cur = byLabel.get(id)
    if (cur) byLabel.set(id, { ...cur, keys: [...new Set([...cur.keys, ...d.keys])] })
    else byLabel.set(id, d)
  }
  return [...byLabel.values()]
}

export function ShortcutHelp({ defs, onClose }: { defs: ShortcutDef[]; onClose: () => void }) {
  const t = useT()
  return (
    <div class="modal modal-open" role="dialog" aria-modal="true" onClick={onClose}>
      <div class="modal-box text-base-content" onClick={(e) => e.stopPropagation()}>
        <h3 class="font-bold text-lg mb-3">{t('board.shortcuts')}</h3>
        <table class="table table-sm">
          <tbody>
            {rows([...defs, ...APP_SHORTCUTS]).map((d, i) => (
              <tr key={i}>
                <td class="whitespace-nowrap">
                  {d.keys.map((k) => (
                    <kbd key={k} class="kbd kbd-sm mr-1">
                      {prettyKey(k)}
                    </kbd>
                  ))}
                </td>
                <td>
                  {t.ref(d.label)}
                  {d.hold && <span class="opacity-60"> · {t('common.holdToConfirm')}</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <div class="modal-action">
          <button type="button" class="btn" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  )
}
