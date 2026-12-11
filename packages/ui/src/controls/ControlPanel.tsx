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
import { controlRoles, setControlRole } from '../prefs.ts'
import { useT } from '../i18n.ts'
import { NamedIcon } from '../icons.tsx'
import type { ClockSource } from '../sync/clock.ts'
import { Select } from '../components/Select.tsx'
import { GuardedButton, PressButton } from './HoldButton.tsx'
import { TimerControl } from './TimerControl.tsx'
import { readableOn, resolveLabel, teamName, teamShort, text } from './util.ts'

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
  /** A solo board's panel (sections can hide, e.g. what only a full table needs). */
  solo?: boolean
}

// Heights are minimums: long labels (e.g. in English) wrap instead of overflowing.
const SIZE = {
  xl: 'btn-xl h-auto min-h-16 sm:min-h-20 py-2 text-xl sm:text-2xl leading-tight',
  lg: 'btn-lg h-auto min-h-14 sm:min-h-16 py-2 text-lg sm:text-xl leading-tight',
  md: 'h-auto min-h-10 py-1.5 leading-tight',
  sm: 'btn-sm',
}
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
      const icon = typeof item.icon === 'function' ? item.icon(ctx) : item.icon
      const width = item.iconOnly ? 'btn-square flex-none! w-auto aspect-square' : 'w-full'
      const btnClass = `btn ${SIZE[item.size ?? 'lg']} ${VARIANT[item.variant ?? 'neutral']} ${active ? 'btn-active ring-2 ring-primary' : ''} ${width}`
      const content = (
        <>
          <NamedIcon name={icon} size={item.iconOnly ? 28 : 22} />
          {!item.iconOnly && label}
        </>
      )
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
            {content}
          </PressButton>
        )
      }
      return (
        <GuardedButton
          guard={item.guard}
          disabled={item.disabled?.(ctx) ?? false}
          class={btnClass}
          {...(btnStyle ? { style: btnStyle } : {})}
          {...(item.iconOnly ? { title: label } : {})}
          onRun={() => run(item.action(ctx))}
        >
          {content}
        </GuardedButton>
      )
    }
    case 'stepper': {
      const btn = item.compact
        ? 'btn btn-sm btn-square shrink-0'
        : 'btn btn-md sm:btn-lg btn-square shrink-0'
      return (
        <div
          class={`flex items-center gap-1 sm:gap-2 w-full ${item.compact ? 'flex-[1_1_7rem]!' : 'flex-[2_1_14rem]!'}`}
        >
          <GuardedButton class={btn} onRun={() => run(item.dec(ctx))} title={`${label} −1`}>
            <IconMinus />
          </GuardedButton>
          <div class="flex-1 min-w-0 text-center">
            <div class="text-xs opacity-70 truncate">{label}</div>
            <div class="text-2xl sm:text-3xl font-board tabular-nums font-bold leading-tight whitespace-nowrap">
              {text(item.value(ctx), t)}
            </div>
          </div>
          <GuardedButton class={btn} onRun={() => run(item.inc(ctx))} title={`${label} +1`}>
            <IconPlus />
          </GuardedButton>
        </div>
      )
    }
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

/**
 * One team's column, laid out like a scorer's sheet: name tag and score on top, the scoring
 * buttons in one row, counters (fouls, timeouts…) as compact rows, then any other buttons.
 */
function TeamCard({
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
  const side = ctx.side!
  const color = ctx.state.teams?.[side].color ?? '#888888'
  const fg = readableOn(color)
  const items = section.items.filter((i) => !(i.kind === 'button' && i.hidden?.(ctx)))
  const score = items.find((i) => i.kind === 'value' && i.big)
  const scoring = items.filter((i) => i.kind === 'button' && i.variant === 'team')
  const fixes = items.filter((i) => i.kind === 'button' && i.variant === 'ghost')
  const counters = items.filter((i) => i.kind === 'stepper')
  const placed = new Set<ControlItem>([...scoring, ...fixes, ...counters])
  if (score) placed.add(score)
  const rest = items.filter((i) => !placed.has(i))
  return (
    <div class="flex flex-col min-w-0 rounded-field bg-base-200 border border-base-300 overflow-hidden">
      <header class="flex items-center gap-2 pl-2 pr-3 py-2 border-b border-base-300">
        <span
          class="shrink-0 rounded-[3px] px-1.5 py-0.5 text-xs font-bold uppercase tracking-wider"
          style={{ background: color, color: fg }}
        >
          {teamShort(ctx.state, side, t)}
        </span>
        <span class="flex-1 min-w-0 truncate text-sm font-semibold">
          {/* Without a custom name the tag already says it all. */}
          {ctx.state.teams?.[side].name ? teamName(ctx.state, side, t) : ''}
        </span>
        {score?.kind === 'value' && (
          <span class="font-board text-4xl sm:text-5xl font-bold tabular-nums leading-none">
            {text(score.value(ctx), t)}
          </span>
        )}
      </header>

      {(scoring.length > 0 || fixes.length > 0) && (
        <div
          class="grid gap-1 p-2"
          style={{
            gridTemplateColumns: `repeat(${scoring.length}, minmax(0, 1fr)) ${'auto '.repeat(fixes.length)}`,
          }}
        >
          {scoring.map((item, i) =>
            item.kind === 'button' ? (
              <GuardedButton
                key={i}
                class={`btn ${scoring.length === 1 ? 'h-24 sm:h-28 text-3xl' : 'h-14 sm:h-16 text-xl'} px-0 font-bold border-0 shadow-none`}
                style={{ background: color, color: fg }}
                disabled={item.disabled?.(ctx) ?? false}
                onRun={() => run(item.action(ctx))}
              >
                {resolveLabel(item.label, ctx, t)}
              </GuardedButton>
            ) : null,
          )}
          {fixes.map((item, i) =>
            item.kind === 'button' ? (
              <GuardedButton
                key={`f${i}`}
                class={`btn btn-ghost ${scoring.length === 1 ? 'h-24 sm:h-28' : 'h-14 sm:h-16'} w-12 px-0 text-lg tabular-nums`}
                disabled={item.disabled?.(ctx) ?? false}
                onRun={() => run(item.action(ctx))}
              >
                {resolveLabel(item.label, ctx, t)}
              </GuardedButton>
            ) : null,
          )}
        </div>
      )}

      {counters.length > 0 && (
        <ul class="flex flex-col divide-y divide-base-300 border-t border-base-300 px-2">
          {counters.map((item, i) => {
            if (item.kind !== 'stepper') return null
            const label = resolveLabel(item.label, ctx, t)
            return (
              <li key={i} class="flex items-center gap-0.5 sm:gap-1 py-1">
                <span class="flex-1 min-w-0 text-xs sm:text-sm leading-tight">{label}</span>
                <GuardedButton
                  class="btn btn-xs sm:btn-sm btn-ghost btn-square"
                  onRun={() => run(item.dec(ctx))}
                  title={`${label} −1`}
                >
                  <IconMinus size={18} />
                </GuardedButton>
                <span class="w-6 sm:w-8 text-center font-board text-xl sm:text-2xl font-bold tabular-nums leading-none">
                  {text(item.value(ctx), t)}
                </span>
                <GuardedButton
                  class="btn btn-xs sm:btn-sm btn-ghost btn-square"
                  onRun={() => run(item.inc(ctx))}
                  title={`${label} +1`}
                >
                  <IconPlus size={18} />
                </GuardedButton>
              </li>
            )
          })}
        </ul>
      )}

      {rest.length > 0 && (
        <div class="flex flex-col gap-1 p-2 border-t border-base-300 [&_.btn]:btn-sm [&_.btn]:h-10">
          {rest.map((item, i) => (
            <Item key={i} item={item} ctx={ctx} clock={clock} run={run} />
          ))}
        </div>
      )}
    </div>
  )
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
        {TEAM_SIDES.map((side) => (
          <TeamCard key={side} section={section} ctx={{ ...ctx, side }} clock={clock} run={run} />
        ))}
      </section>
    )
  }
  const layout =
    section.layout === 'row'
      ? // Items keep a usable width and wrap to the next line on narrow screens.
        'flex flex-row flex-wrap gap-2 [&>*]:flex-[1_1_9rem] [&>*]:min-w-0'
      : section.layout === 'inline'
        ? // Everything at its own width; the text buttons share what is left. Square icon
          // buttons keep their own height (not the row's) so they stay small.
          'flex flex-row gap-1.5 sm:gap-2 [&>*]:flex-none [&>*]:w-auto [&>.btn:not(.btn-square)]:flex-[1_1_0] [&>.btn]:px-2 [&>.btn-square]:self-center [&>.btn-square]:min-h-0 [&>.btn-square]:h-12'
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

/** Every panel ends with the signal button(s): the sport's sounds, played on the displays. */
function signalSection(sport: SportDefinition): ControlSection {
  const kinds = sport.signals ?? ['buzzer', 'horn']
  return {
    id: 'signal',
    layout: 'row',
    items: kinds.map((kind) => ({
      kind: 'button' as const,
      label:
        kinds.length === 1 ? { key: 'sounds.signal' as const } : { key: `sounds.${kind}` as const },
      icon: 'IconSpeakerphone',
      size: 'md' as const,
      action: () => ({ type: 'signal.sound', payload: { kind } }),
    })),
  }
}

/** All / timekeeper / scorer…: which part of the panel this device shows. */
function RoleSwitch({ sport, role }: { sport: SportDefinition; role: string | null }) {
  const t = useT()
  const options = [
    { id: null, label: t('roles.all') },
    ...sport.controlRoles!.map((r) => ({ id: r.id, label: t.ref(r.label) })),
  ]
  return (
    <div class="join w-full" role="group" aria-label={t('roles.panelView')}>
      {options.map((o) => (
        <button
          key={o.id ?? ''}
          type="button"
          class={`join-item btn btn-sm flex-1 ${role === o.id ? 'btn-primary' : ''}`}
          aria-pressed={role === o.id}
          onClick={() => setControlRole(sport.id, o.id)}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Renders a sport's declarative control schema. Used by the controller and solo mode. */
export function ControlPanel({
  sport,
  state,
  clock,
  run,
  disabled,
  schema,
  solo,
}: ControlPanelProps) {
  // Some labels depend on time (e.g. start vs pause); a slow tick keeps them fresh.
  const now = useTicker(clock, 500)
  const ctx: ControlContext = { state, now, ...(solo ? { solo } : {}) }
  const roles = schema ? undefined : sport.controlRoles
  const role = roles?.find((r) => r.id === controlRoles.value[sport.id]) ?? null
  // A role's view: its sections plus those no role claims.
  const claimed = new Set(roles?.flatMap((r) => r.sections))
  const shown = (s: ControlSection) => !role || role.sections.includes(s.id) || !claimed.has(s.id)
  const sections = (schema ?? [...sport.controls, signalSection(sport)]).filter(shown)
  const panel = renderSections(sections, ctx, clock, run, disabled)
  return roles ? (
    <div class="flex flex-col gap-3">
      <RoleSwitch sport={sport} role={role?.id ?? null} />
      {panel}
    </div>
  ) : (
    panel
  )
}

function renderSections(
  sections: ControlSection[],
  ctx: ControlContext,
  clock: ClockSource,
  run: ControlPanelProps['run'],
  disabled: boolean | undefined,
) {
  const render = (section: ControlSection, i: number) => (
    <div key={section.id} style={{ order: i }}>
      <Section section={section} ctx={ctx} clock={clock} run={run} />
    </div>
  )
  const indexed = sections.map((s, i) => [s, i] as const)
  const teams = indexed.filter(([s]) => s.layout === 'teams')
  const others = indexed.filter(([s]) => s.layout !== 'teams')
  const state_ = disabled ? 'pointer-events-none opacity-50 grayscale' : ''
  // Wide screens: clocks and game controls on the left, the teams on the right, so the
  // whole panel fits without scrolling. Narrow screens keep the sport's own order.
  if (teams.length === 0 || others.length === 0)
    return (
      <div class={`flex flex-col gap-4 ${state_}`} aria-disabled={disabled}>
        {indexed.map(([s, i]) => render(s, i))}
      </div>
    )
  return (
    <div
      class={`flex flex-col gap-4 md:grid md:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] md:items-start ${state_}`}
      aria-disabled={disabled}
    >
      <div class="max-md:contents md:flex md:flex-col md:gap-4">
        {others.map(([s, i]) => render(s, i))}
      </div>
      <div class="max-md:contents md:flex md:flex-col md:gap-4">
        {teams.map(([s, i]) => render(s, i))}
      </div>
    </div>
  )
}
