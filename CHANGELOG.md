# Changelog

Generated from the git history by `pnpm changelog`.

## 1.1.0 — 2026-12-11

### Features

- **avalon**: board game companion board for Avalon
- **avalon**: start / pause and reset the discussion timer from the panel; successful quests in blue
- **avalon**: setting to switch the discussion timer off
- **avalon**: tap to cycle quests, rejected teams and the assassin's pick on solo boards; no leader in solo

## 1.0.0-alpha — 2026-12-10

### Features

- **basketball**: solo-board gestures for the shot clock, team fouls and timeouts
- solo-board gestures for every sport
- mute a single display from its top-bar sound button
- the mouse wheel swipes on solo boards
- turn off browser zoom, scrolling and selection on solo boards
- throttle the mouse wheel per notch, keep one step per trackpad scroll
- **solo**: swipe a clock's minutes and seconds separately
- **basketball**: tap the solo shot clock to stop it, double-tap to switch it off
- **solo**: show touch gestures instead of keyboard shortcuts on phones and tablets
- **board**: explain Add to Home Screen instead of full screen on iPhone and iPad
- **board**: use real full screen on iOS outside solo mode
- **basketball**: timekeeper and scorer views of the control panel
- **controls**: scorer and match views for every ball sport

### Fixes

- address code review findings
- keep drop-down lists on screen near the right edge
- open a new solo board on the board even before layouts.json loads
- **solo**: take over from a frozen host tab; save only real changes
- **pwa**: Update reloads in every window that shows the prompt
- **basketball**: keep the 24 / 14 buttons beside the shot clock on phones

## 0.6.0 — 2026-12-09

### Features

- **solo**: open on the board itself, operated by swipe and tap; control panel behind a corner icon; display windows stay control-free
- leaderboard board with live ranking, spotlight, paging and swipe/tap on solo boards
- build:static produces a frontend-only, offline-mode-only build in dist-static/
- **timer**: seconds-only last minute, green-to-red countdown background and flashing below a chosen time
- **basketball**: timeouts count up: + takes a timeout, − gives one back
- tennis, pickleball and baseball/softball boards scored by their official rules
- **basketball**: options to hide the bonus label and to show team fouls as lights
- a signal button in every control panel sounds the buzzer (or horn) on the displays
- **basketball**: the shot clock horn is one long, higher-pitched blast instead of three short ones
- every control panel offers both the low and the high buzzer
- Dockerfile, compose file and Docker deployment docs

### Fixes

- **ui**: taps right after a page load were swallowed by the double-tap guard; solo hosts step down when frozen in the back/forward cache

## 0.5.0 — 2026-12-09

### Features

- **ui**: add solo mode with IndexedDB storage, Web Locks host election and BroadcastChannel sync
- **index**: add solo board list, creation and controller pages
- **ui**: add custom Select, dialog and colour picker components
- let each timer choose when to show tenths of a second
- split table tennis into its own sport with its own board
- **index**: redesign the home page with sports grouped by category
- swipe numbers up or down on solo boards to change them
- shot clock hold, on/off and auto-off; display options move to settings
- **basketball**: give the shot clock its own expiry sound
- timeouts use a −/+ stepper so a timeout can be given back
- add a general scoreboard; group the timer and scoreboard under General
- **ui**: redesign team cards as a scoresheet and lay panels out in two columns on wide screens
- timeout lights turn on when used; basketball period −/+ correction
- **basketball**: show the shot clock on/off switch as an eye icon
- installable PWA with offline service worker and update prompt
- sets / games won can be corrected with −/+ in volleyball, badminton and table tennis

### Fixes

- **core**: generate ids without crypto.randomUUID on insecure origins
- **ui**: control panels adapt to small and short screens without overflowing in either language

## 0.4.0 — 2026-12-08

### Features

- **scripts**: add new-sport and new-board scaffolds
- **core**: add volleyball and badminton / table tennis sports
- **board-volleyball-classic**: add volleyball layout
- **board-badminton-classic**: add badminton / table tennis layout

### Fixes

- **ui**: displays default to the Mocha theme regardless of the system scheme

## 0.3.0 — 2026-12-08

### Features

- **core**: add seconds-only clock format for shot clocks
- **ui**: support hidden buttons, compact timers, big values and merged shortcut help
- **core**: add basketball sport with FIBA, NBA, 3x3 and school presets
- **board-basketball-classic**: add full-screen basketball layout
- **board-basketball-overlay**: add lower-third broadcast layout
- **index**: edit team names and colours; narrow the undo toast to destructive actions

### Fixes

- **server**: validate team info when creating a room

## 0.2.0 — 2026-12-08

### Features

- **index**: offer one-tap undo after resets and time changes

## 0.1.0 — 2026-12-08

### Features

- **core**: add timer math, formatting and clock offset estimation
- **core**: add board engine with action history, protocol types, i18n and timer sport
- **server**: add rooms with passwords, tokens, persistence, timer expiry and pairing
- **theme**: bundle board digit fonts, add flash, transparency and high-contrast styles
- **ui**: add transports, clock sync, i18n binding, control panel renderer and board shell
- **server**: add room lookup endpoint
- **board-timer-classic**: add full-screen timer layout
- **index**: add home, create, controller, pairing and claim pages

## 0.0.0 — 2026-12-08

### Features

- **core**: scaffold core package with protocol version
- **theme**: add catppuccin and rose pine daisyui themes with contrast tests
- **ui**: add hash router, theme sync and theme switch
- **server**: add express server with healthz, static hosting and socket.io
- **index**: scaffold index app with tailwind and daisyui
- **board-timer-classic**: scaffold timer board app
