import { useEffect, useRef, useState } from 'preact/hooks'
import type { ComponentChildren } from 'preact'
import { haptic } from '../board/device.ts'
import { useT } from '../i18n.ts'

export interface GuardedButtonProps {
  guard?: 'confirm' | 'longPress' | undefined
  class?: string
  disabled?: boolean
  title?: string
  style?: Record<string, string>
  onRun: () => void
  children: ComponentChildren
}

const HOLD_MS = 600

/** A button with optional mis-tap protection: hold for 600 ms, or tap twice to confirm. */
export function GuardedButton({
  guard,
  class: cls = '',
  disabled,
  title,
  style,
  onRun,
  children,
}: GuardedButtonProps) {
  const t = useT()
  const [armed, setArmed] = useState(false)
  const [holding, setHolding] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const last = useRef(-Infinity)

  useEffect(() => () => void (timer.current && clearTimeout(timer.current)), [])

  const run = () => {
    // swallow double-taps within 150 ms
    const now = performance.now()
    if (now - last.current < 150) return
    last.current = now
    haptic(guard ? [10, 40, 10] : 10)
    onRun()
  }

  if (guard === 'longPress') {
    const start = (e: PointerEvent) => {
      if (disabled) return
      ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
      setHolding(true)
      haptic(5)
      timer.current = setTimeout(() => {
        setHolding(false)
        run()
      }, HOLD_MS)
    }
    const cancel = () => {
      if (timer.current) clearTimeout(timer.current)
      setHolding(false)
    }
    return (
      <button
        type="button"
        class={`${cls} relative overflow-hidden select-none touch-none`}
        disabled={disabled}
        style={style}
        title={title ?? t('common.holdToConfirm')}
        onPointerDown={start}
        onPointerUp={cancel}
        onPointerLeave={cancel}
        onPointerCancel={cancel}
        onKeyDown={(e) => e.key === 'Enter' && run()}
        onContextMenu={(e) => e.preventDefault()}
      >
        <span
          class="absolute inset-y-0 left-0 bg-current opacity-20 pointer-events-none"
          style={{
            width: holding ? '100%' : '0%',
            transition: holding ? `width ${HOLD_MS}ms linear` : 'none',
          }}
        />
        {children}
      </button>
    )
  }

  if (guard === 'confirm') {
    return (
      <button
        type="button"
        class={`${cls} ${armed ? 'btn-warning' : ''}`}
        disabled={disabled}
        style={armed ? undefined : style}
        title={title}
        onClick={() => {
          if (armed) {
            setArmed(false)
            run()
          } else {
            setArmed(true)
            haptic(5)
            setTimeout(() => setArmed(false), 3000)
          }
        }}
      >
        {armed ? t('common.confirm') : children}
      </button>
    )
  }

  return (
    <button type="button" class={cls} disabled={disabled} title={title} style={style} onClick={run}>
      {children}
    </button>
  )
}

export interface PressButtonProps {
  class?: string
  disabled?: boolean
  style?: Record<string, string>
  onPress: () => void
  onRelease: () => void
  children: ComponentChildren
}

/** Acts on press and on release (e.g. hold 24 to show it, let go to start the countdown). */
export function PressButton({
  class: cls = '',
  disabled,
  style,
  onPress,
  onRelease,
  children,
}: PressButtonProps) {
  const down = useRef(false)
  const press = () => {
    if (disabled || down.current) return
    down.current = true
    haptic(10)
    onPress()
  }
  const release = () => {
    if (!down.current) return
    down.current = false
    onRelease()
  }
  return (
    <button
      type="button"
      class={`${cls} select-none touch-none`}
      disabled={disabled}
      style={style}
      onPointerDown={(e) => {
        ;(e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId)
        press()
      }}
      onPointerUp={release}
      onPointerCancel={release}
      onLostPointerCapture={release}
      onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && !e.repeat && press()}
      onKeyUp={(e) => (e.key === 'Enter' || e.key === ' ') && release()}
      onBlur={release}
      onContextMenu={(e) => e.preventDefault()}
    >
      {children}
    </button>
  )
}
