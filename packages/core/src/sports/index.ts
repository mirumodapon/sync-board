// Sport registry. A new sport adds one line here and one in ./messages.ts.
import type { SportDefinition } from '../engine/sport.ts'
import { timer } from './timer/index.ts'

export const sports: Record<string, SportDefinition> = {
  timer,
}

export const SPORT_IDS = Object.keys(sports)

export function getSport(id: string): SportDefinition | undefined {
  return Object.hasOwn(sports, id) ? sports[id] : undefined
}
