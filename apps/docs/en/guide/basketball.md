# Basketball

## Rule presets

| Preset         | Periods    | Overtime | Shot clock | Team-foul penalty            | Timeouts                                    |
| -------------- | ---------- | -------- | ---------- | ---------------------------- | ------------------------------------------- |
| FIBA (default) | 4 × 10 min | 5 min    | 24 / 14 s  | from the 5th foul per period | 2 first half, 3 second half, 1 per overtime |
| NBA            | 4 × 12 min | 5 min    | 24 / 14 s  | from the 5th foul per period | 7 per game, 2 per overtime                  |
| 3x3            | 1 × 10 min | none     | 12 s       | from the 7th foul            | 1                                           |
| School         | 4 × 8 min  | 5 min    | 24 / 14 s  | from the 5th foul per period | 2 first half, 3 second half                 |

When creating the board you can enter team names, a short name (up to 4 characters, used by the broadcast bar) and team colours. Change them later under **Settings → Teams**.

## Clocks

- **Start / pause** controls the game clock and the shot clock together.
- The game clock shows tenths under one minute; the shot clock shows tenths under five seconds. The **Tenths** option under the game clock switches this to never, last minute or always, on every display.
- **The game clock keeps running when the shot clock expires**: only the shot clock stops and the buzzer sounds. Press `24` or `14` to reset it; during live play it keeps counting after a reset.
- **When the game clock expires** the shot clock stops, the buzzer sounds and the period ends. After the last period the board shows **Final** if a team leads; on a tie, **Next period** starts overtime.
- A **timeout** (tap twice to confirm) stops both clocks and uses one timeout.

## Fouls and periods

- A team shows **Bonus** one foul before the penalty (the 4th foul in FIBA): the next foul gives free throws.
- **Next period** needs a **long press**. It resets both clocks and the team fouls, and refills timeouts at half time.
- Overtime continues the 4th period's team fouls (FIBA).
- **New game** (long press) clears the score but keeps the teams.

## Keyboard shortcuts

| Key         | Action                          |
| ----------- | ------------------------------- |
| `Space`     | Game + shot clock start / pause |
| `Q` `W` `E` | Home +1 / +2 / +3               |
| `I` `O` `P` | Away +1 / +2 / +3               |
| `A` / `L`   | Home / away −1                  |
| `S` / `K`   | Home / away team foul +1        |
| `D` / `J`   | Home / away timeout             |
| `Z` / `X`   | Shot clock reset 24 / 14        |
| `←` / `→`   | Possession arrow home / away    |
| `N` (hold)  | Next period                     |

Shortcuts use the physical key position, so they work with any keyboard layout or input method.

## Layouts

- **Classic** (`board-basketball-classic`): full screen. Landscape shows home | clocks | away; portrait screens put the clocks on top and the scores below.
- **Broadcast bar** (`board-basketball-overlay`): a lower-third score bar. Add `?transparent=1` to the URL for a transparent background and use it as an OBS **Browser Source**, for example:

  ```
  http://SERVER:3000/board-basketball-overlay/?transparent=1#/r/ROOMCODE
  ```

Under **Share → Displays** on the controller you can switch each display's layout remotely.
