import { catppuccin } from './catppuccin.ts'
import { rosePine } from './rose-pine.ts'

/** Every theme. Adding a theme = adding one ThemeDef here (or in a palette file). */
export const themeDefs = [...catppuccin, ...rosePine]
