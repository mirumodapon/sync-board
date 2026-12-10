// Sport registry. A new sport adds one line here and one in ./messages.ts.
import type { SportDefinition } from '../engine/sport.ts'
import { basketball } from './basketball/index.ts'
import { timer } from './timer/index.ts'
import { volleyball } from './volleyball/index.ts'
import { badminton } from './badminton/index.ts'
import { tabletennis } from './tabletennis/index.ts'
import { scoreboard } from './scoreboard/index.ts'
import { leaderboard } from './leaderboard/index.ts'
import { tennis } from './tennis/index.ts'
import { pickleball } from './pickleball/index.ts'
import { baseball } from './baseball/index.ts'
import { avalon } from './avalon/index.ts'

export const sports: Record<string, SportDefinition> = {
  timer,
  scoreboard,
  leaderboard,
  basketball,
  volleyball,
  badminton,
  tabletennis,
  tennis,
  pickleball,
  baseball,
  avalon,
}

export const SPORT_IDS = Object.keys(sports)

export function getSport(id: string): SportDefinition | undefined {
  return Object.hasOwn(sports, id) ? sports[id] : undefined
}
