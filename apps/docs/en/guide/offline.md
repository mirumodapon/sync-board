# Offline mode and installing the app

## Offline mode

No server or network needed: the board lives in **this device's browser**, and the controls and the display are on the same device.

1. Home → **Offline mode** → pick a board type.
2. It opens **straight on the board**, with no control panel: every number is changed right on the board (see below).
3. The icon at the bottom right opens the **control panel** (all buttons and settings); **Back to board** returns.
4. **Open display window** in the control panel opens a **display-only** window (drag it to an external screen or projector) with no buttons or gestures.
5. Close one window and the other takes over. After a reload, or the next time you open it, the board continues where it was. If clocks were running when it closed, you are asked whether to pause them.

### Operating on the board

- **Swipe a number up to add one, down to subtract one**: scores, team fouls, games, match number, and the game clock, shot clock and timer (minutes and seconds are set separately: swipe the minutes for ±1 minute, the seconds for ±1 second; a clock showing seconds only moves ±1 second).
- **Tap a clock** to start or pause it; in basketball, **tap the shot clock** to stop or restart it alone (the game clock keeps running), and **double-tap** it to switch the shot clock off or back on (when off, double-tap where it was).
- **Tap a score** to add a point (in baseball, tap R for a run); in tennis and pickleball the tap means that side won the rally.
- **Tap a team name** to give that team the serve (volleyball, badminton, table tennis, tennis; pickleball before the first rally).
- When a set, game or match is over, **swipe the status in the middle to the left** for the next one; on the plain scoreboard, swipe the match number left for the next match.
- Sets won (volleyball) and games won (badminton, table tennis) can be corrected by swiping up or down; volleyball's **timeout lights** work like basketball's (below).
- Baseball: **tap B / S / O** for a ball, strike or out (walks, strikeouts and side changes follow), **tap H / E** to add one; **swipe the inning left** for the next half-inning, right to go back; tap a base to toggle a runner.
- Timer: **swipe the clock left** to reset it (a countdown goes back to its full time, a stopwatch to zero).
- On a computer, the **mouse wheel** works as a swipe: scroll up for a swipe up, down for a swipe down, and Shift + scroll (or a sideways trackpad scroll) for left and right. Each notch of a mouse wheel is one swipe (at most one every 0.1 s when you spin it); on a trackpad one scroll is one swipe, however long it coasts.
- More in basketball:
  - **Swipe the shot clock left to reset it to 24, right for 14** (the same order as the 24 / 14 buttons on the control panel).
  - **Tap the team fouls** to add one; after the penalty count (5 in FIBA) the next tap goes back to 0.
  - **Tap the timeout lights** to take a timeout (both clocks stop); once all are used, the next tap clears them. You can also swipe the lights up to take one, or down to give one back.
- On a phone or tablet, the **hand button** at the top right of the board lists how to operate that board by touch. With a keyboard attached, all shortcuts work too (listed under "With a keyboard" in the same window, or behind the keyboard button on a computer).

### When an online room loses the server

If a display loses the server for more than 30 seconds, **Continue offline from the current state** appears at the bottom and turns the current state into an offline board.

## Install as an app (PWA)

When Sync Board is opened over HTTPS (or on `localhost`) it can be installed:

- **Chrome / Edge**: the install icon at the right of the address bar.
- **iOS Safari**: Share → **Add to Home Screen**. The Home Screen app keeps its data apart from Safari, so offline boards made in Safari won't show up in it.
- **Android Chrome**: menu → **Install app**.

Once installed, or after one visit, the home page, offline mode and every board open without a network. When a new version is ready, **A new version is available** appears at the bottom: it switches only when you press **Update**, so press **Later** during a game.

For HTTPS on a LAN see [LAN and HTTPS](/en/deploy/lan).
