# Offline mode and installing the app

## Offline mode

No server or network needed: the board lives in **this device's browser**, and the controls and the display are on the same device.

1. Home → **Offline mode** → pick a board type.
2. Then either:
   - **Open display window** opens the board in another window (drag it to an external screen or projector) and you operate from the first one.
   - **Single screen** shows the board and the control panel together, e.g. on one tablet at the side of the court.
3. Close one window and the other takes over. After a reload, or the next time you open it, the board continues where it was. If clocks were running when it closed, you are asked whether to pause them.

### Swipe on the board

In offline mode you can **swipe a number up to add one or down to subtract one** right on the board: scores, team fouls, games, match number, and the game clock, shot clock and timer (the timer moves ±10 s, basketball clocks ±1 s).

### When an online room loses the server

If a display loses the server for more than 30 seconds, **Continue offline from the current state** appears at the bottom and turns the current state into an offline board.

## Install as an app (PWA)

When Sync Board is opened over HTTPS (or on `localhost`) it can be installed:

- **Chrome / Edge**: the install icon at the right of the address bar.
- **iOS Safari**: Share → **Add to Home Screen**.
- **Android Chrome**: menu → **Install app**.

Once installed, or after one visit, the home page, offline mode and every board open without a network. When a new version is ready, **A new version is available** appears at the bottom: it switches only when you press **Update**, so press **Later** during a game.

For HTTPS on a LAN see [LAN and HTTPS](/en/deploy/lan).
