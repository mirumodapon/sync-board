import { useEffect } from 'preact/hooks'
import { IconApps, IconShare2, IconSquarePlus } from '@tabler/icons-preact'
import { homeScreenHint } from '../board/device.ts'
import { useT } from '../i18n.ts'

const close = () => (homeScreenHint.value = false)

/** On iPhone / iPad the full-screen button explains "Add to Home Screen" instead. */
export function HomeScreenHint() {
  const t = useT()
  const open = homeScreenHint.value
  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])
  if (!open) return null
  const steps = [
    [<IconShare2 size={20} />, t('homeScreen.share')],
    [<IconSquarePlus size={20} />, t('homeScreen.add')],
    [<IconApps size={20} />, t('homeScreen.open')],
  ] as const
  return (
    <div
      class="modal modal-open z-[60]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="home-screen-title"
      onClick={close}
    >
      <div
        class="modal-box text-base-content flex flex-col gap-3"
        onClick={(e) => e.stopPropagation()}
      >
        <h3 id="home-screen-title" class="font-bold text-lg">
          {t('homeScreen.title')}
        </h3>
        <p class="opacity-80">{t('homeScreen.why')}</p>
        <ol class="flex flex-col gap-2">
          {steps.map(([icon, text], i) => (
            <li key={i} class="flex items-start gap-3">
              <span class="badge badge-primary badge-sm shrink-0 mt-0.5">{i + 1}</span>
              <span class="shrink-0 opacity-70" aria-hidden="true">
                {icon}
              </span>
              <span>{text}</span>
            </li>
          ))}
        </ol>
        <p class="text-sm opacity-60">{t('homeScreen.storage')}</p>
        <div class="modal-action">
          <button type="button" class="btn" onClick={close}>
            {t('common.close')}
          </button>
        </div>
      </div>
    </div>
  )
}
