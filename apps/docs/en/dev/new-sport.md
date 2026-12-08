# Adding a sport

A sport definition holds the rules: its state, its actions, what the control panel looks like and its keyboard shortcuts. The server, the controller and solo mode all use it directly, so **no changes** are needed in `core/src/engine`, `apps/server` or `apps/index`.

## 1. Scaffold

```sh
pnpm new:sport volleyball
```

This creates `packages/core/src/sports/volleyball/` (`index.ts`, `i18n.ts`, `volleyball.test.ts`) and adds one registration line each to `sports/index.ts` and `sports/messages.ts`. The skeleton already typechecks and passes its test.

## 2. State and options

```ts
export interface VolleyballOptions {
  setsToWin: number
  pointsPerSet: number
}
export interface VolleyballState {
  options: VolleyballOptions // required: "new game" rebuilds the initial state from it
  sets: { home: number; away: number }[]
  serving: TeamSide | null
}
```

- `optionsSchema` (valibot) validates the options sent when a board is created; `defaultOptions` are the defaults.
- `presets` are rule sets offered when creating a board; their `options` only list what differs from the defaults.
- `createInitialState(options)` returns `{ sport, timers }`. Return `timers: {}` if the sport has no clock.
- With `teams: true` the board has home and away teams (names, short names and colours are handled for you).

## 3. Actions and the reducer

```ts
actions: {
  'point.add': {
    schema: v.object({ side: v.picklist(['home', 'away']), delta: v.picklist([1, -1]) }),
    describe: (p, state) => ({ key: 'volleyball.history.point', params: { team: … } }),
  },
},
reduce(state, action, ctx) { … }
```

Rules:

- **Reducers must be pure**: never read `Date.now()`, never use randomness, never mutate their input. Use `ctx.now` for time and `ctx.timers` for timer operations. Return the same `state` object when nothing changes (the server relies on it).
- Every action can be undone by default (opt out with `undoable: false`). Undo replays the remaining actions, so you never write inverse logic.
- `describe` returns a text description of the action (an i18n key and parameters), shown in the undo toast.
- Shared actions are built in: `timer.start / pause / set / adjust / reset / configure`, `team.update`, `settings.set`, `board.reset`.
- To react to a timer reaching zero (e.g. end of period), implement `onTimerExpire(state, timerId, ctx)`.

## 4. Control panel

`controls` is a declarative list of sections; the controller and solo mode render it:

| `layout`                 | Meaning                                                                                             |
| ------------------------ | --------------------------------------------------------------------------------------------------- |
| `teams`                  | Items are rendered once per team in two columns tinted with the team colours; items read `ctx.side` |
| `row` / `grid` / `stack` | Row / two-column grid / column                                                                      |

| `kind`              | Use                                                                                                                       |
| ------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| `button`            | `guard: 'longPress' \| 'confirm'` against accidents, `variant: 'team'` for team colours, `active` / `disabled` / `hidden` |
| `stepper`           | − value +                                                                                                                 |
| `timer`             | Clock with start / pause, adjust, set, reset; `compact` for a small secondary clock                                       |
| `toggle` / `select` | Switch / drop-down                                                                                                        |
| `value`             | Read-only value; `big` for large digits                                                                                   |
| `custom`            | A component registered with `registerCustomControl(name, Component)`                                                      |

`label` can be a string, a `{ key, params }` reference, or a function of the state returning either.

## 5. Shortcuts

```ts
shortcuts: [
  { keys: ['ArrowLeft'], label: { key: 'volleyball.shortcuts.point' }, group: 'score', run: point('home', 1) },
  { keys: ['KeyN'], label: { key: 'volleyball.shortcuts.next' }, group: 'game', hold: true, run: … },
]
```

`keys` are `KeyboardEvent.code` values (physical key positions, independent of input methods), optionally prefixed with `Shift+` or `Mod+` (Ctrl / ⌘). `hold: true` requires a 0.6 s press. Definitions sharing a `label` are merged into one line in the help overlay.

## 6. Translations

`i18n.ts` uses `zh-TW` as the source of truth; `en` must have exactly the same keys and `{parameters}` (a test checks it). Reference strings as `volleyball.xxx`.

## 7. Tests

In `volleyball.test.ts`, create an engine with `BoardEngine.create({ sportId: 'volleyball', … })`, `dispatch` actions and check the state. Cover every action and the edge cases (two-point lead, caps…).

```sh
pnpm test
```

## 8. Layout

Finally create a display with [Adding a layout](./new-board). Layouts import types and helpers from `@sync-board/core/sports/volleyball`.
