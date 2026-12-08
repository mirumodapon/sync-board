import { IconCheck } from '@tabler/icons-preact'
import { useEffect, useRef, useState } from 'preact/hooks'
import { readableOn } from '../controls/util.ts'

/** Team colours that stay distinguishable on dark and light boards. */
export const TEAM_SWATCHES = [
  '#d20f39',
  '#e64553',
  '#fe640b',
  '#df8e1d',
  '#f9e2af',
  '#40a02b',
  '#179299',
  '#04a5e5',
  '#1e66f5',
  '#7287fd',
  '#8839ef',
  '#ea76cb',
  '#4c4f69',
  '#9ca0b0',
  '#ffffff',
  '#11111b',
]

const HEX = /^#[0-9a-f]{6}$/i

/** Swatch button with our own palette popover and a hex field (no native colour dialog). */
export function ColorPicker({
  value,
  onChange,
  label,
}: {
  value: string
  onChange: (hex: string) => void
  label: string
}) {
  const [open, setOpen] = useState(false)
  const [draft, setDraft] = useState(value)
  const root = useRef<HTMLDivElement>(null)
  useEffect(() => setDraft(value), [value])
  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => !root.current?.contains(e.target as Node) && setOpen(false)
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', outside)
    document.addEventListener('keydown', esc)
    return () => {
      document.removeEventListener('pointerdown', outside)
      document.removeEventListener('keydown', esc)
    }
  }, [open])
  const choose = (hex: string) => {
    onChange(hex.toLowerCase())
    setOpen(false)
  }
  return (
    <div ref={root} class="relative shrink-0">
      <button
        type="button"
        class="btn btn-square border-base-300"
        style={{ background: value }}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      />
      {open && (
        <div
          role="dialog"
          aria-label={label}
          class="absolute z-50 top-full mt-1 left-0 w-60 rounded-box bg-base-100 border border-base-300 p-3 shadow-xl flex flex-col gap-3"
        >
          <div class="grid grid-cols-6 gap-2">
            {TEAM_SWATCHES.map((c) => (
              <button
                key={c}
                type="button"
                class="size-8 rounded-field border border-base-300 grid place-items-center"
                style={{ background: c, color: readableOn(c) }}
                aria-label={c}
                aria-pressed={c === value.toLowerCase()}
                onClick={() => choose(c)}
              >
                {c === value.toLowerCase() && <IconCheck size={16} />}
              </button>
            ))}
          </div>
          <label class="input input-sm w-full font-mono">
            <span
              class="size-4 rounded-sm shrink-0"
              style={{ background: HEX.test(draft) ? draft : value }}
            />
            <input
              value={draft}
              maxLength={7}
              aria-label="hex"
              onInput={(e) => setDraft((e.currentTarget as HTMLInputElement).value.trim())}
              onKeyDown={(e) => e.key === 'Enter' && HEX.test(draft) && choose(draft)}
              onBlur={() =>
                HEX.test(draft) &&
                draft.toLowerCase() !== value.toLowerCase() &&
                onChange(draft.toLowerCase())
              }
            />
          </label>
        </div>
      )}
    </div>
  )
}
