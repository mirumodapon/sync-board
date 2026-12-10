// Tabler icons referenced by name from sport definitions (which live in core and cannot import
// Preact components). Only the icons listed here are bundled.
import {
  IconArrowBackUp,
  IconArrowBigLeft,
  IconArrowBigRight,
  IconArrowsExchange,
  IconBallBasketball,
  IconCircleDotted,
  IconBallBaseball,
  IconBallFootball,
  IconBallTennis,
  IconBallVolleyball,
  IconClock,
  IconHandStop,
  IconMinus,
  IconEye,
  IconEyeOff,
  IconEraser,
  IconFeather,
  IconPingPong,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlayerTrackNext,
  IconPlus,
  IconRefresh,
  IconScoreboard,
  IconSpeakerphone,
  IconStopwatch,
  IconTrophy,
  IconCheck,
  IconSwords,
  IconX,
  type Icon,
} from '@tabler/icons-preact'

export const ICONS: Record<string, Icon> = {
  IconArrowBackUp,
  IconArrowBigLeft,
  IconArrowBigRight,
  IconArrowsExchange,
  IconBallBasketball,
  IconCircleDotted,
  IconBallBaseball,
  IconBallFootball,
  IconBallTennis,
  IconBallVolleyball,
  IconClock,
  IconHandStop,
  IconMinus,
  IconEye,
  IconEyeOff,
  IconEraser,
  IconFeather,
  IconPingPong,
  IconPlayerPause,
  IconPlayerPlay,
  IconPlayerTrackNext,
  IconPlus,
  IconRefresh,
  IconScoreboard,
  IconSpeakerphone,
  IconStopwatch,
  IconTrophy,
  IconCheck,
  IconSwords,
  IconX,
}

export function NamedIcon({
  name,
  size = 20,
  class: cls,
}: {
  name: string | undefined
  size?: number
  class?: string
}) {
  const C = name ? ICONS[name] : undefined
  return C ? <C size={size} class={cls} aria-hidden="true" /> : null
}
