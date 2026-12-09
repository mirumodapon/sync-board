import type { ComponentChildren } from 'preact'
import { IconCheck, IconChevronDown } from '@tabler/icons-preact'
import { useEffect, useId, useLayoutEffect, useRef, useState } from 'preact/hooks'

export interface SelectOption<T extends string = string> {
  value: T
  label: string
  /** Shown before the label, in the list and on the button. */
  icon?: ComponentChildren
  disabled?: boolean
}

export interface SelectProps<T extends string = string> {
  value: T | ''
  options: SelectOption<T>[]
  onChange: (value: T) => void
  /** Accessible name; also shown as a prefix when `inlineLabel`. */
  label: string
  inlineLabel?: boolean
  placeholder?: string
  /** Icon on the button (e.g. a language icon). */
  icon?: ComponentChildren
  size?: 'xs' | 'sm' | 'md' | 'lg'
  disabled?: boolean
  /** Below the `sm` breakpoint show only the icon (e.g. in a crowded top bar). */
  compact?: boolean
  class?: string
}

const SIZE = { xs: 'btn-xs', sm: 'btn-sm', md: '', lg: 'btn-lg' }
/** Gap kept between an open list and the edge of the screen (half of `max-w` below's 1rem). */
const EDGE = 8

/**
 * Drop-down list drawn by us (not the browser's native picker) so it looks the same on every
 * device. Keyboard: ↑ ↓ Home End to move, Enter / Space to pick, Esc to close, letters to jump.
 */
export function Select<T extends string = string>({
  value,
  options,
  onChange,
  label,
  inlineLabel = false,
  placeholder,
  icon,
  size = 'md',
  disabled = false,
  compact = false,
  class: cls = '',
}: SelectProps<T>) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const [above, setAbove] = useState(false)
  const [shift, setShift] = useState(0)
  const root = useRef<HTMLDivElement>(null)
  const list = useRef<HTMLUListElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const id = useId()
  const current = options.find((o) => o.value === value)

  const show = () => {
    if (disabled) return
    setActive(
      Math.max(
        0,
        options.findIndex((o) => o.value === value),
      ),
    )
    setShift(0)
    setOpen(true)
  }
  const close = (focus = true) => {
    setOpen(false)
    if (focus) button.current?.focus()
  }
  const pick = (i: number) => {
    const o = options[i]
    if (!o || o.disabled) return
    if (o.value !== value) onChange(o.value)
    close()
  }

  // Open upwards when there is no room below, and slide sideways so the list never runs off the
  // screen (e.g. menus in a top-right corner) and so never widens the page.
  useLayoutEffect(() => {
    if (!open || !root.current || !list.current) return
    const r = root.current.getBoundingClientRect()
    const vw = document.documentElement.clientWidth
    const w = list.current.offsetWidth
    setAbove(
      r.bottom + list.current.offsetHeight + 8 > window.innerHeight &&
        r.top > window.innerHeight / 2,
    )
    setShift(Math.max(EDGE - r.left, Math.min(0, vw - EDGE - w - r.left)))
  }, [open])

  useEffect(() => {
    if (!open) return
    list.current?.children[active]?.scrollIntoView({ block: 'nearest' })
  }, [open, active])

  useEffect(() => {
    if (!open) return
    const outside = (e: PointerEvent) => {
      if (!root.current?.contains(e.target as Node)) close(false)
    }
    document.addEventListener('pointerdown', outside)
    return () => document.removeEventListener('pointerdown', outside)
  }, [open])

  const move = (from: number, step: number) => {
    for (let i = 1; i <= options.length; i++) {
      const n = (from + step * i + options.length * 2) % options.length
      if (!options[n]?.disabled) return n
    }
    return from
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (disabled) return
    if (!open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault()
        show()
      }
      return
    }
    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault()
        setActive((a) => move(a, 1))
        break
      case 'ArrowUp':
        e.preventDefault()
        setActive((a) => move(a, -1))
        break
      case 'Home':
        e.preventDefault()
        setActive(move(-1, 1))
        break
      case 'End':
        e.preventDefault()
        setActive(move(options.length, -1))
        break
      case 'Enter':
      case ' ':
        e.preventDefault()
        pick(active)
        break
      case 'Escape':
      case 'Tab':
        close(e.key === 'Escape')
        break
      default:
        if (e.key.length === 1) {
          const k = e.key.toLowerCase()
          const n = options.findIndex((o, i) => i > active && o.label.toLowerCase().startsWith(k))
          const m = n === -1 ? options.findIndex((o) => o.label.toLowerCase().startsWith(k)) : n
          if (m !== -1) setActive(m)
        }
    }
  }

  return (
    <div ref={root} class={`relative inline-block ${cls}`}>
      <button
        ref={button}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-label={label}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        disabled={disabled}
        class={`btn ${SIZE[size]} w-full justify-between gap-2 font-normal border-base-300 bg-base-100`}
        onClick={() => (open ? close() : show())}
        onKeyDown={onKeyDown}
      >
        <span class="flex items-center gap-2 min-w-0">
          {icon}
          {inlineLabel && <span class="opacity-60 whitespace-nowrap">{label}</span>}
          <span class={`contents ${compact ? 'max-sm:hidden' : ''}`}>
            {current?.icon}
            <span class="truncate">{current?.label ?? placeholder ?? ''}</span>
          </span>
        </span>
        <IconChevronDown
          size={16}
          class={`shrink-0 opacity-60 transition-transform ${open ? 'rotate-180' : ''}`}
          aria-hidden="true"
        />
      </button>
      {open && (
        <ul
          ref={list}
          id={`${id}-list`}
          role="listbox"
          aria-label={label}
          style={{ left: `${shift}px` }}
          class={`menu absolute z-50 ${above ? 'bottom-full mb-1' : 'top-full mt-1'} min-w-full w-max max-w-[calc(100vw-1rem)] max-h-72 overflow-y-auto flex-nowrap rounded-box bg-base-100 border border-base-300 p-1 shadow-xl text-base-content`}
        >
          {options.map((o, i) => (
            <li key={o.value} role="presentation" class={o.disabled ? 'menu-disabled' : ''}>
              <button
                type="button"
                id={`${id}-${i}`}
                role="option"
                aria-selected={o.value === value}
                aria-disabled={o.disabled}
                tabIndex={-1}
                class={`flex items-center gap-2 ${i === active ? 'menu-active' : ''}`}
                onPointerMove={() => !o.disabled && setActive(i)}
                onClick={() => pick(i)}
              >
                <IconCheck
                  size={16}
                  class={o.value === value ? '' : 'invisible'}
                  aria-hidden="true"
                />
                {o.icon}
                <span class="whitespace-nowrap">{o.label}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
