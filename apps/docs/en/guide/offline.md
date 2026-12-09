# Offline mode and installing the app

## Offline mode

No server or network needed: the board lives in **this device's browser**, and the controls and the display are on the same device.

1. Home → **Offline mode** → pick a board type.
2. It opens **straight on the board**, with no control panel: every number is changed right on the board (see below).
3. The icon at the bottom right opens the **control panel** (all buttons and settings); **Back to board** returns.
4. **Open display window** in the control panel opens a **display-only** window (drag it to an external screen or projector) with no buttons or gestures.
5. Close one window and the other takes over. After a reload, or the next time you open it, the board continues where it was. If clocks were running when it closed, you are asked whether to pause them.

### Operating on the board

- **Swipe a number up to add one, down to subtract one**: scores, team fouls, games, match number, and the game clock, shot clock and timer (the timer moves ±10 s, basketball clocks ±1 s).
- **Tap a clock** to start or pause it; in basketball, tapping the shot clock resets it to 24.
- More in basketball:
  - **Swipe the shot clock left to reset it to 24, right for 14** (the same order as the 24 / 14 buttons on the control panel).
  - **Tap the team fouls** to add one; after the penalty count (5 in FIBA) the next tap goes back to 0.
  - **Tap the timeout lights** to take a timeout (both clocks stop); once all are used, the next tap clears them. You can also swipe the lights up to take one, or down to give one back.
- With a keyboard attached, all shortcuts work too.

### When an online room loses the server

If a display loses the server for more than 30 seconds, **Continue offline from the current state** appears at the bottom and turns the current state into an offline board.

## Install as an app (PWA)

When Sync Board is opened over HTTPS (or on `localhost`) it can be installed:

- **Chrome / Edge**: the install icon at the right of the address bar.
- **iOS Safari**: Share → **Add to Home Screen**.
- **Android Chrome**: menu → **Install app**.

Once installed, or after one visit, the home page, offline mode and every board open without a network. When a new version is ready, **A new version is available** appears at the bottom: it switches only when you press **Update**, so press **Later** during a game.

For HTTPS on a LAN see [LAN and HTTPS](/en/deploy/lan).
