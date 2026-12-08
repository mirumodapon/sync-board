# Baseball / softball

A line score by inning with R (runs) / H (hits) / E (errors), plus balls, strikes, outs and the bases. The visitors bat in the top half, the home team in the bottom half.

## Presets

| Preset                                             | Innings | Extra innings                                      |
| -------------------------------------------------- | ------- | -------------------------------------------------- |
| Baseball, 9 innings (default)                      | 9       | normal                                             |
| Baseball, 9 innings (extra innings: runner on 2nd) | 9       | runner on 2nd each extra half (MLB regular season) |
| Softball, 7 innings (extra innings: runner on 2nd) | 7       | runner on 2nd each extra half                      |
| Youth, 6 innings                                   | 6       | normal                                             |

## Rules applied automatically

- **Four balls**: the batter goes to first; runners move up only when forced, and a run scores with the bases loaded.
- **Three strikes** are an out; a **foul** is a strike but never the third one.
- **Three outs** switch sides and clear the count and the bases.
- If the home team leads after the top of the last inning, it does not bat and the game is over (the line score shows X).
- In the bottom of the last or an extra inning, the game ends as soon as the home team leads (walk-off).
- A tie goes to extra innings, optionally with a runner on 2nd at the start of each extra half-inning.
- **Run (mercy) rules** differ by league and are left to the operator.

## Controls

- At the top: **Ball**, **Strike**, **Foul**, **Out**.
- Balls, strikes and outs can be corrected with −/+; the base buttons toggle runners, and **Walk** covers intentional walks and hit batters.
- Each team: **Run** (counted in the current inning), −1, and −/+ for hits and errors.
- **Inning** −/+ corrects the current half-inning.
- Keyboard: `B` ball, `S` strike, `F` foul, `O` out, `R` run for the batting team.
- Offline mode: swipe R / H / E or the count up or down to correct them, tap a base to toggle a runner.
