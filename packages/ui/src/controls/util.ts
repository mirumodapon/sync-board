import type {
  BoardState,
  ControlContext,
  Label,
  MessageRef,
  TeamSide,
  Translator,
} from '@sync-board/core'

export function resolveLabel<S>(
  label: Label<S> | undefined,
  ctx: ControlContext<S>,
  t: Translator,
): string {
  if (label === undefined) return ''
  const v = typeof label === 'function' ? label(ctx) : label
  return typeof v === 'string' ? v : t.ref(v)
}

export function text(v: MessageRef | string | number, t: Translator): string {
  return typeof v === 'object' ? t.ref(v) : String(v)
}

export function teamName(state: BoardState, side: TeamSide, t: Translator): string {
  return state.teams?.[side].name || t(side === 'home' ? 'common.home' : 'common.away')
}

export function teamShort(state: BoardState, side: TeamSide, t: Translator): string {
  const team = state.teams?.[side]
  return (
    team?.shortName || team?.name.slice(0, 4) || t(side === 'home' ? 'common.home' : 'common.away')
  )
}

/** Black or white, whichever reads better on `hex`. */
export function readableOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((c) => {
    const v = c / 255
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4
  }) as [number, number, number]
  const l = 0.2126 * r + 0.7152 * g + 0.0722 * b
  return l > 0.179 ? '#000000' : '#ffffff'
}
