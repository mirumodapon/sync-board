# Getting started

Sync Board has **displays** (TVs, projectors, tablets) that show the board full screen, and **controllers** (phones, tablets, laptops) that operate it remotely. Every device just needs to reach the same Sync Board server — no app to install.

## 1. Create a board

1. On the controller, open the Sync Board home page and pick a type under **Create board** (e.g. Timer).
2. Choose the rules and display layout, and set a **control password** (leave it empty to get a random 6-digit one).
3. Press **Create**. The control page shows the **room code** and **control password**.

::: tip
Room codes are 6 letters/digits (I, L, O and U are never used). Only the creator sees the password: share it with people who should control the board.
:::

## 2. Connect a display

Pick any of these:

| Method       | Best for                      | Steps                                                                               |
| ------------ | ----------------------------- | ----------------------------------------------------------------------------------- |
| QR code      | tablets, phones               | Scan **Open display** on the controller's **Share** tab                             |
| Pairing code | TVs, projectors (no keyboard) | Open `/#/pair` on the display; enter the 4-digit code under **Share → Add display** |
| Room code    | any device                    | Open a board URL (e.g. `/board-timer-classic/`) and type the room code              |

Browsers only play sound after the page has been touched: if "Tap to enable sound" shows at the bottom left, tap the screen once. Tapping does **not** enter full screen; use the full-screen button at the top right (or the `F` key) when you want it. On iPhone and iPad a web page leaves full screen when you swipe down, which clashes with swiping on the board, so on **offline boards** there the button explains **Add to Home Screen** instead: opened from the Home Screen there are no browser bars (and the button is hidden). Boards in an online room go full screen as usual (iPhone Safari can't make a page full screen, so there the button shows the same guide).

## 3. Operating the timer

- **Start / pause**: the big button. After a countdown reaches zero, pressing start begins again from the top.
- **Adjust**: ±10 s, ±1 min.
- **Set**: type a time such as `90` (seconds), `5:00` or `1:30:00`.
- **Reset**: **press and hold** to avoid accidents.
- **Tenths**: choose when to show tenths of a second: board default, never, last minute only, or always (e.g. `4:59.8`).
- Every control panel ends with **Low buzzer** and **High buzzer** buttons that sound a long signal on the displays at any time (end of a break, a substitution…). In basketball the game clock ends with the low one and the shot clock with the high one.
- The **speaker button** at the top right of a display: the first tap enables sound (browsers require it); after that it **mutes this device**. The choice is remembered on that device and does not affect other displays. To silence every display, turn sound off under **Settings**.
- The timer has more options (**Settings → Board options**):
  - **Last 60 s: seconds only**: `0:45` shows as `45`.
  - **Countdown background from green to red**: the less time is left, the redder it gets, readable from across the room.
  - **Flash the background**: below the chosen time (5 s to 5 min) the background flashes, and keeps flashing at zero until reset.
- **Undo / redo**: arrows at the top right, or `Ctrl/⌘ + Z`, `Ctrl/⌘ + Shift + Z`.

### Keyboard shortcuts (timer)

| Key                       | Action         |
| ------------------------- | -------------- |
| `Space`                   | Start / pause  |
| `↑` / `↓`                 | ±10 seconds    |
| `Shift + ↑` / `Shift + ↓` | ±1 minute      |
| `R` (hold)                | Reset          |
| `?`                       | Show shortcuts |

## 4. Several controllers

Send the **Invite a controller** link or QR code from the **Share** tab. The other person opens it and enters the control password. Without the password they can only watch.

- When someone else changes the board, other controllers see a short notice.
- The creator can **change the password** in **Settings**: every other controller loses control immediately and must re-join with the new password.
- 5 wrong passwords from one IP within 10 minutes trigger a temporary lockout.

### Splitting the job: control panel views

For ball games, the top of the control panel picks which part to show, so two people can share the job on two devices:

| Sport                                                               | Views                                                                                                            |
| ------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Basketball                                                          | **Timekeeper** (clocks, shot clock, period, buzzers) / **Scorer** (points, fouls, timeouts, possession)          |
| Volleyball, tennis, badminton, table tennis, pickleball, scoreboard | **Scorer** (both teams' points, serve, sets / games, timeouts) / **Match** (next set / game, new match, buzzers) |
| Baseball / softball                                                 | **Count & bases** (balls, strikes, outs, bases) / **Scorer** (runs, hits, errors, inning, buzzers)               |

Each device remembers its choice. It's only a view, not a permission: switch back to **All** at any time. It works in offline mode too.

## 5. Display settings

**Settings → All displays** on the controller sets language, theme, sound, font size, digit style (standard or seven-segment) and high-contrast mode for every display.

A display can also switch its own language and theme (move the mouse or tap; buttons appear at the top right). **The most recent change wins**: if a display switches back after the controller changed it, the display's choice holds until the controller changes it again.

## 6. Disconnects and persistence

- Timers **keep running** on a display that lost its connection; a badge shows the status and the board resyncs when it reconnects.
- Rooms and game state survive a server restart (persistence is on by default).
- Rooms close after 12 hours idle, or 7 days after creation.
