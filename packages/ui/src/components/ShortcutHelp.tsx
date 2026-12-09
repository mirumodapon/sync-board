import type { ComponentChildren } from 'preact'
import {
  IconArrowLeft,
  IconArrowsHorizontal,
  IconArrowsVertical,
  IconHandClick,
  IconHandFinger,
} from '@tabler/icons-preact'
import type { GestureHelp, GestureKind, ShortcutDef } from '@sync-board/core'
import { useT } from '../i18n.ts'
import { APP_SHORTCUTS, prettyKey } from '../controls/shortcuts.ts'

/** A phone or tablet: the primary pointer is a finger. */
export const isTouchScreen = () => matchMedia('(pointer: coarse)').matches

const GESTURE_ICON: Record<GestureKind, ComponentChildren> = {
  tap: <IconHandFinger size={20} />,
  doubletap: <IconHandClick size={20} />,
  vertical: <IconArrowsVertical size={20} />,
  horizontal: <IconArrowsHorizontal size={20} />,
  left: <IconArrowLeft size={20} />,
}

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

function Shortcuts({ defs }: { defs: ShortcutDef[] }) {
  const t = useT()
  return (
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
  )
}

/**
 * Keyboard shortcuts; on a touch screen given `gestures`, how to operate the board by touch
 * instead, with the shortcuts folded away for an attached keyboard.
 */
export function ShortcutHelp({
  defs,
  gestures,
  onClose,
}: {
  defs: ShortcutDef[]
  gestures?: GestureHelp[]
  onClose: () => void
}) {
  const t = useT()
  const touch = Boolean(gestures?.length) && isTouchScreen()
  return (
    <div class="modal modal-open" role="dialog" aria-modal="true" onClick={onClose}>
      <div class="modal-box text-base-content" onClick={(e) => e.stopPropagation()}>
        <h3 class="font-bold text-lg mb-3">{t(touch ? 'gestures.title' : 'board.shortcuts')}</h3>
        {touch ? (
          <>
            <ul class="flex flex-col gap-2">
              {gestures!.map((g, i) => (
                <li key={i} class="flex items-start gap-3">
                  <span class="shrink-0 opacity-70" aria-hidden="true">
                    {GESTURE_ICON[g.gesture]}
                  </span>
                  <span>{t.ref(g.label)}</span>
                </li>
              ))}
            </ul>
            <details class="mt-4">
              <summary class="cursor-pointer opacity-70">{t('gestures.keyboard')}</summary>
              <Shortcuts defs={defs} />
            </details>
          </>
        ) : (
          <Shortcuts defs={defs} />
        )}
        <div class="modal-action">
          <button type="button" class="btn" onClick={onClose}>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  )
}
