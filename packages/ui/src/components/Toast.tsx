import { signal } from '@preact/signals'
import { DialogHost } from './Dialog.tsx'
import { HomeScreenHint } from './HomeScreenHint.tsx'

export interface ToastItem {
  id: number
  text: string
  kind: 'info' | 'error' | 'success'
  action?: { label: string; run: () => void }
}

export const toasts = signal<ToastItem[]>([])
let seq = 0

export function toast(
  text: string,
  kind: ToastItem['kind'] = 'info',
  action?: ToastItem['action'],
  ms = 4000,
) {
  const id = ++seq
  toasts.value = [...toasts.value.slice(-2), { id, text, kind, ...(action ? { action } : {}) }]
  setTimeout(() => dismiss(id), ms)
  return id
}

export function dismiss(id: number) {
  toasts.value = toasts.value.filter((t) => t.id !== id)
}

/** Toasts and dialogs; every page renders it once. */
export function Toasts() {
  return (
    <>
      <DialogHost />
      <HomeScreenHint />
      <div
        class="toast toast-top toast-center z-50 w-max max-w-[90vw]"
        role="status"
        aria-live="polite"
      >
        {toasts.value.map((t) => (
          <div
            key={t.id}
            class={`alert ${t.kind === 'error' ? 'alert-error' : t.kind === 'success' ? 'alert-success' : 'alert-info'} shadow-lg`}
          >
            <span>{t.text}</span>
            {t.action && (
              <button
                type="button"
                class="btn btn-sm"
                onClick={() => {
                  t.action!.run()
                  dismiss(t.id)
                }}
              >
                {t.action.label}
              </button>
            )}
          </div>
        ))}
      </div>
    </>
  )
}
