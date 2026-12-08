import { signal } from '@preact/signals'
import { useEffect, useRef } from 'preact/hooks'
import { useT } from '../i18n.ts'

interface DialogRequest {
  id: number
  title: string
  message?: string
  /** Text shown selectable (e.g. a link to copy by hand). */
  copyText?: string
  confirmLabel?: string
  cancelLabel?: string | null
  danger?: boolean
  resolve: (ok: boolean) => void
}

const queue = signal<DialogRequest[]>([])
let seq = 0

/** Our own confirm(): resolves true when confirmed. Requires <Toasts /> (which hosts dialogs). */
export function confirmDialog(opts: Omit<DialogRequest, 'id' | 'resolve'>): Promise<boolean> {
  return new Promise((resolve) => {
    queue.value = [...queue.value, { ...opts, id: ++seq, resolve }]
  })
}

/** Shows text the user can select and copy (fallback when the clipboard API is unavailable). */
export function showTextDialog(title: string, text: string): Promise<boolean> {
  return confirmDialog({ title, copyText: text, cancelLabel: null })
}

function close(req: DialogRequest, ok: boolean) {
  queue.value = queue.value.filter((d) => d.id !== req.id)
  req.resolve(ok)
}

export function DialogHost() {
  const t = useT()
  const req = queue.value[0]
  const confirmBtn = useRef<HTMLButtonElement>(null)
  const text = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (!req) return
    if (req.copyText) text.current?.select()
    else confirmBtn.current?.focus()
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close(req, false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [req?.id])
  if (!req) return null
  return (
    <div
      class="modal modal-open z-[60]"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby={`dlg-${req.id}`}
    >
      <div class="modal-box text-base-content flex flex-col gap-3">
        <h3 id={`dlg-${req.id}`} class="font-bold text-lg">
          {req.title}
        </h3>
        {req.message && <p class="opacity-80">{req.message}</p>}
        {req.copyText && (
          <input
            ref={text}
            class="input w-full font-mono"
            readOnly
            value={req.copyText}
            onFocus={(e) => (e.currentTarget as HTMLInputElement).select()}
          />
        )}
        <div class="modal-action">
          {req.cancelLabel !== null && (
            <button type="button" class="btn" onClick={() => close(req, false)}>
              {req.cancelLabel ?? t('common.cancel')}
            </button>
          )}
          <button
            ref={confirmBtn}
            type="button"
            class={`btn ${req.danger ? 'btn-error' : 'btn-primary'}`}
            onClick={() => close(req, true)}
          >
            {req.confirmLabel ??
              (req.cancelLabel === null ? t('common.close') : t('common.confirm'))}
          </button>
        </div>
      </div>
      <div class="modal-backdrop" onClick={() => close(req, false)} />
    </div>
  )
}
