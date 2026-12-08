import type { ComponentType } from 'preact'
import { IconMinus, IconPlus } from '@tabler/icons-preact'
import {
  TEAM_SIDES,
  type ActionInput,
  type BoardState,
  type ControlContext,
  type ControlSchema,
  type ControlItem,
  type ControlSection,
  type SportDefinition,
  type TeamSide,
} from '@sync-board/core'
import { useTicker } from '../hooks.ts'
import { useT } from '../i18n.ts'
import { NamedIcon } from '../icons.tsx'
import type { ClockSource } from '../sync/clock.ts'
import { Select } from '../components/Select.tsx'
import { GuardedButton, PressButton } from './HoldButton.tsx'
import { TimerControl } from './TimerControl.tsx'
import { readableOn, resolveLabel, teamName, text } from './util.ts'

export interface CustomControlProps {
  state: BoardState
  clock: ClockSource
  side?: TeamSide
  run: (a: ActionInput | ActionInput[] | null) => void
}
const custom = new Map<string, ComponentType<CustomControlProps>>()
/** Sports with special needs register a component and reference it as { kind: 'custom' }. */
export function registerCustomControl(name: string, component: ComponentType<CustomControlProps>) {
  custom.set(name, component)
}

export interface ControlPanelProps {
  sport: SportDefinition
  state: BoardState
  clock: ClockSource
  /** Sends actions; the panel never talks to a transport directly. */
  run: (a: ActionInput | ActionInput[] | null) => void
  disabled?: boolean
  /** Defaults to the sport's controls (the Settings tab passes `sport.settings`). */
  schema?: ControlSchema
}

const SIZE = { xl: 'btn-xl h-20 text-2xl', lg: 'btn-lg h-16 text-xl', md: '', sm: 'btn-sm' }
const VARIANT = {
  primary: 'btn-primary',
  secondary: 'btn-secondary',
  accent: 'btn-accent',
  neutral: 'btn-neutral',
  danger: 'btn-error btn-outline',
  team: '',
  ghost: 'btn-ghost',
}

function Item({
  item,
  ctx,
  clock,
  run,
}: {
  item: ControlItem
  ctx: ControlContext
  clock: ClockSource
  run: ControlPanelProps['run']
}) {
  const t = useT()
  const label = 'label' in item ? resolveLabel(item.label, ctx, t) : ''
  switch (item.kind) {
    case 'button': {
      if (item.hidden?.(ctx)) return null
      const teamColor =
        item.variant === 'team' && ctx.side ? ctx.state.teams?.[ctx.side].color : undefined
      const active = item.active?.(ctx)
      const btnClass = `btn ${SIZE[item.size ?? 'lg']} ${VARIANT[item.variant ?? 'neutral']} ${active ? 'btn-active ring-2 ring-primary' : ''} w-full`
      const btnStyle = teamColor
        ? { background: teamColor, color: readableOn(teamColor), borderColor: teamColor }
        : undefined
      if (item.release) {
        const release = item.release
        return (
          <PressButton
            class={btnClass}
            disabled={item.disabled?.(ctx) ?? false}
            {...(btnStyle ? { style: btnStyle } : {})}
            onPress={() => run(item.action(ctx))}
            onRelease={() => run(release(ctx))}
          >
            <NamedIcon name={item.icon} size={22} />
            {label}
          </PressButton>
        )
      }
      return (
        <GuardedButton
          guard={item.guard}
          disabled={item.disabled?.(ctx) ?? false}
          class={`btn ${SIZE[item.size ?? 'lg']} ${VARIANT[item.variant ?? 'neutral']} ${active ? 'btn-active ring-2 ring-primary' : ''} w-full`}
          {...(teamColor
            ? {
                style: {
                  background: teamColor,
                  color: readableOn(teamColor),
                  borderColor: teamColor,
                },
              }
            : {})}
          onRun={() => run(item.action(ctx))}
        >
          <NamedIcon name={item.icon} size={22} />
          {label}
        </GuardedButton>
      )
    }
    case 'stepper':
      return (
        <div class="flex items-center gap-2 w-full">
          <GuardedButton
            class="btn btn-lg btn-square"
            onRun={() => run(item.dec(ctx))}
            title={`${label} −1`}
          >
            <IconMinus />
          </GuardedButton>
          <div class="flex-1 text-center">
            <div class="text-xs opacity-70">{label}</div>
            <div class="text-3xl font-board tabular-nums font-bold">{text(item.value(ctx), t)}</div>
          </div>
          <GuardedButton
            class="btn btn-lg btn-square"
            onRun={() => run(item.inc(ctx))}
            title={`${label} +1`}
          >
            <IconPlus />
          </GuardedButton>
        </div>
      )
    case 'timer':
      return <TimerControl item={item} state={ctx.state} clock={clock} label={label} run={run} />
    case 'toggle':
      return (
        <label class="flex items-center justify-between gap-3 w-full py-2">
          <span>{label}</span>
          <input
            type="checkbox"
            class="toggle toggle-primary toggle-lg"
            checked={item.value(ctx)}
            onChange={() => run(item.action(ctx))}
          />
        </label>
      )
    case 'select': {
      const options = typeof item.options === 'function' ? item.options(ctx) : item.options
      return (
        <Select
          class="w-full"
          label={label}
          inlineLabel
          value={item.value(ctx)}
          options={options.map((o) => ({ value: o.value, label: text(o.label, t) }))}
          onChange={(v) => run(item.action(v, ctx))}
        />
      )
    }
    case 'value':
      return (
        <div class="text-center w-full">
          {label && <div class="text-xs opacity-70">{label}</div>}
          <div
            class={
              item.big
                ? 'font-board text-6xl font-bold tabular-nums leading-none py-1'
                : 'text-2xl font-bold'
            }
          >
            {text(item.value(ctx), t)}
          </div>
        </div>
      )
    case 'custom': {
      const C = custom.get(item.component)
      return C ? (
        <C state={ctx.state} clock={clock} run={run} {...(ctx.side ? { side: ctx.side } : {})} />
      ) : null
    }
  }
}

function Section({
  section,
  ctx,
  clock,
  run,
}: {
  section: ControlSection
  ctx: ControlContext
  clock: ClockSource
  run: ControlPanelProps['run']
}) {
  const t = useT()
  if (section.visible && !section.visible(ctx)) return null
  const title = section.title ? resolveLabel(section.title, ctx, t) : ''
  if (section.layout === 'teams') {
    return (
      <section class="grid grid-cols-2 gap-2">
        {TEAM_SIDES.map((side) => {
          const color = ctx.state.teams?.[side].color ?? '#888888'
          const sideCtx = { ...ctx, side }
          return (
            <div
              key={side}
              class="flex flex-col gap-2 rounded-box bg-base-200 p-2 border-t-8"
              style={{ borderTopColor: color }}
            >
              <div class="flex items-center gap-2 font-bold truncate">
                <span
                  class="inline-block size-3 rounded-full shrink-0"
                  style={{ background: color, outline: `1px solid ${readableOn(color)}33` }}
                />
                <span class="truncate">{teamName(ctx.state, side, t)}</span>
              </div>
              {section.items.map((item, i) => (
                <Item key={i} item={item} ctx={sideCtx} clock={clock} run={run} />
              ))}
            </div>
          )
        })}
      </section>
    )
  }
  const layout =
    section.layout === 'row'
      ? 'flex flex-row flex-wrap gap-2 [&>*]:flex-1'
      : section.layout === 'grid'
        ? 'grid grid-cols-2 gap-2'
        : 'flex flex-col gap-2'
  return (
    <section class="flex flex-col gap-2">
      {title && <h3 class="text-sm font-semibold opacity-70">{title}</h3>}
      <div class={layout}>
        {section.items.map((item, i) => (
          <Item key={i} item={item} ctx={ctx} clock={clock} run={run} />
        ))}
      </div>
    </section>
  )
}

/** Renders a sport's declarative control schema. Used by the controller and solo mode. */
export function ControlPanel({ sport, state, clock, run, disabled, schema }: ControlPanelProps) {
  // Some labels depend on time (e.g. start vs pause); a slow tick keeps them fresh.
  const now = useTicker(clock, 500)
  const ctx: ControlContext = { state, now }
  return (
    <div
      class={`flex flex-col gap-4 ${disabled ? 'pointer-events-none opacity-50 grayscale' : ''}`}
      aria-disabled={disabled}
    >
      {(schema ?? sport.controls).map((section) => (
        <Section key={section.id} section={section} ctx={ctx} clock={clock} run={run} />
      ))}
    </div>
  )
}
