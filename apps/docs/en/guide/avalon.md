# Avalon

A companion board for the hidden-role game: it shows only what **every player may see** — the five quest results, the rejected teams, the current leader and a discussion timer. Roles stay with the cards; the board never records them.

## Creating

Pick the number of players (5–10). It sets each quest's team size and the number of good and evil players, both shown on the board:

| Players | Quests 1–5 team size | Good · Evil |
| ------- | -------------------- | ----------- |
| 5       | 2 · 3 · 2 · 3 · 3    | 3 · 2       |
| 6       | 2 · 3 · 4 · 3 · 4    | 4 · 2       |
| 7       | 2 · 3 · 3 · 4 · 4    | 4 · 3       |
| 8–10    | 3 · 4 · 4 · 5 · 5    | 5–6 · 3–4   |

With 7 or more players, **quest 4 needs 2 fails** to fail; the board marks it under the quest.

## Playing

1. **Team vote**: once the leader proposes a team and everyone votes, press **Approved** or **Rejected** on the control panel. After every vote the leader passes to the next seat and the discussion timer goes back to the top.
2. **Rejected teams** add up on the track at the bottom; **five in a row hand the game to evil**. An approved team clears the track.
3. **On the quest**: after collecting the quest cards, press **Fails: N** (0 up to the team size). The board shows a successful quest in blue and a failed one in red and shows the number of fail cards.
4. **Three failed quests**: evil wins.
5. **Three successful quests**: the **assassin** chooses; press **Hit** or **Missed** and the board shows the winning side.

Use **Undo** at the top right to take back a mistake. The leader can also be set with − / + (e.g. to choose who leads first). **Hold** **New game** to start again with the same players.

## Offline board: tap to cycle

On an offline (solo) board, the board itself is the control; every tap moves to the next state:

- **A quest**: success → fail → not played (a tapped result has no fail-card count).
- **The rejected track**: +1; at five evil wins, one more tap clears it.
- **The headline** (after three good quests): hit → missed → undecided.

The winner always follows the current quests, rejected teams and the assassin's pick, so a wrong tap is fixed by tapping round again, or with Undo on the control panel. Offline boards **leave the leader out** (on the board and on the control panel).

## Discussion timer

The **Discussion** countdown at the top of the control panel (2 minutes by default) has **Start / Pause** and **Reset** buttons beside it and takes ±10 s; the displays chime when it runs out. The discussion length and the number of players are in **Settings → Board options** (changing the players starts a new game). Don't need a timer? Switch off **Discussion timer** there: the board and the control panel no longer show the time and nothing chimes (a new game keeps the choice).

On an offline board: **tap** the time to start / pause it, **swipe** the minutes or the seconds up / down, **swipe left** to reset.

## Keyboard shortcuts

| Key     | Action                         |
| ------- | ------------------------------ |
| `Space` | Discussion timer start / pause |
| `A`     | Team approved                  |
| `R`     | Team rejected                  |
| `0`–`5` | Quest result: fail cards       |
| `?`     | Show the shortcut help         |
