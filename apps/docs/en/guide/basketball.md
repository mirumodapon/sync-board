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
- The game clock shows tenths under one minute; the shot clock shows tenths under five seconds. Change either under **Settings → Board options** to never, last minute or always; every display follows.
- **Hold `24` or `14`** (or the `Z` / `X` key) and the shot clock stays at 24 / 14; **let go and it starts counting** (if the game clock is stopped, it waits for Start).
- **The game clock keeps running when the shot clock expires**: only the shot clock stops, with one long high-pitched horn. The game clock ends with one long low buzzer, so the two are easy to tell apart.
- The **eye icon** next to the shot clock switches it off: hidden, not running and silent. Press it again to bring it back at 24.
- By default the shot clock **switches itself off while the game clock shows less time** (hidden and silent). Turn this off under **Settings → Board options**.
- **When the game clock expires** the shot clock stops, the buzzer sounds and the period ends. After the last period the board shows **Final** if a team leads; on a tie, **Next period** starts overtime.
- **Timeouts** count the timeouts **used**: + takes a timeout and stops both clocks, − gives one back if it was pressed by mistake. The timeout lights on the board light up as they are used.

## Fouls and periods

- A team shows **Bonus** one foul before the penalty (the 4th foul in FIBA): the next foul gives free throws. It can be turned off under **Settings → Board options**.
- **Team fouls as lights** shows team fouls as a row of lights (one per foul up to the penalty) instead of a number; they turn to the alert colour in the bonus.
- **Next period** needs a **long press**. It resets both clocks and the team fouls, and refills timeouts at half time.
- Overtime continues the 4th period's team fouls (FIBA).
- **New game** (long press) clears the score but keeps the teams.

## Timekeeper and scorer

The top of the control panel switches between **All**, **Timekeeper** and **Scorer**, so two people can split the job on two devices:

- **Timekeeper**: game clock, shot clock, period, next period, new game, buzzers.
- **Scorer**: points, team fouls, timeouts, possession.

It's a view each device remembers, not a permission: any controller can switch back to **All** at any time. Other sports' views are listed in [Getting started](./getting-started#splitting-the-job-control-panel-views).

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
