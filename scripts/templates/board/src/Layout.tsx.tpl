import type { TeamSide } from '@sync-board/core'
import { teamName, type LayoutProps } from '@sync-board/ui'

// Replace `any` with your sport's state type, imported from its own entry point:
//   import type { VolleyballState } from '@sync-board/core/sports/volleyball'
// Size everything with container units (cqw / cqh / cqmin) so it fits any screen.
export function __Component__({ state, t }: LayoutProps<any>) {
  const side = (s: TeamSide) => (
    <section class="flex flex-col items-center justify-center gap-[2cqmin]">
      <h2 class="text-[6cqmin] font-semibold">{teamName(state, s, t)}</h2>
      <span class="font-board font-bold leading-none text-[min(30cqw,50cqh)]">{state.sport.score?.[s] ?? 0}</span>
    </section>
  )
  return <div class="grid h-full grid-cols-2 items-center">{[side('home'), side('away')]}</div>
}
