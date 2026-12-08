// Sport registry. A new sport adds one line here and one in ./messages.ts.
import type { SportDefinition } from '../engine/sport.ts'
import { basketball } from './basketball/index.ts'
import { timer } from './timer/index.ts'

export const sports: Record<string, SportDefinition> = {
  timer,
  basketball,
}

export const SPORT_IDS = Object.keys(sports)

export function getSport(id: string): SportDefinition | undefined {
  return Object.hasOwn(sports, id) ? sports[id] : undefined
}
