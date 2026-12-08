# 新增球類

球類（sport）定義規則：有哪些狀態、哪些操作、控制面板長什麼樣子、有哪些快捷鍵。Server、控制端與單機模式都直接使用這份定義，**不需要修改** `core/src/engine`、`apps/server` 或 `apps/index`。

## 1. 產生骨架

```sh
pnpm new:sport volleyball
```

會建立 `packages/core/src/sports/volleyball/`（`index.ts`、`i18n.ts`、`volleyball.test.ts`），並在 `sports/index.ts` 與 `sports/messages.ts` 各加入一行註冊。骨架本身就能通過型別檢查與測試。

## 2. 定義狀態與選項

```ts
export interface VolleyballOptions {
  setsToWin: number
  pointsPerSet: number
}
export interface VolleyballState {
  options: VolleyballOptions // 必填：「新比賽」會用它重建初始狀態
  sets: { home: number; away: number }[]
  serving: TeamSide | null
}
```

- `optionsSchema`（valibot）驗證建立看板時送來的選項；`defaultOptions` 是預設值。
- `presets` 是建立看板時可選的規則組合，`options` 只需列出與預設不同的欄位。
- `createInitialState(options)` 回傳 `{ sport, timers }`。不需要計時器就回傳 `timers: {}`。
- `teams: true` 時看板有主客隊（隊名、簡稱、顏色由共用功能處理）。

## 3. 操作（actions）與 reducer

```ts
actions: {
  'point.add': {
    schema: v.object({ side: v.picklist(['home', 'away']), delta: v.picklist([1, -1]) }),
    describe: (p, state) => ({ key: 'volleyball.history.point', params: { team: … } }),
  },
},
reduce(state, action, ctx) { … }
```

規則：

- **reducer 必須是純函式**：不可讀 `Date.now()`、不可用亂數、不可修改傳入的物件。時間請用 `ctx.now`，計時器操作用 `ctx.timers`。沒有變化時回傳原本的 `state`（伺服器據此判斷「無變更」）。
- 所有操作預設可以復原（`undoable: false` 可關閉）。復原是「重播其餘操作」，所以不需要自己寫反向邏輯。
- `describe` 回傳操作的文字說明（i18n key + 參數），用於「復原」提示。
- 共用操作已內建：`timer.start / pause / set / adjust / reset / configure`、`team.update`、`settings.set`、`board.reset`。
- 計時器歸零時若需要連動（例如比賽時鐘歸零 → 節間），實作 `onTimerExpire(state, timerId, ctx)`。

## 4. 控制面板

`controls` 是宣告式的區塊清單，控制端與單機模式會自動產生介面：

| `layout`                 | 說明                                                                      |
| ------------------------ | ------------------------------------------------------------------------- |
| `teams`                  | 項目會為主、客隊各產生一次，分成兩欄並套用隊伍顏色；項目內可讀 `ctx.side` |
| `row` / `grid` / `stack` | 橫排 / 兩欄格線 / 直排                                                    |

| `kind`              | 用途                                                                                                         |
| ------------------- | ------------------------------------------------------------------------------------------------------------ |
| `button`            | 按鈕；`guard: 'longPress' \| 'confirm'` 防誤觸、`variant: 'team'` 使用隊色、`active` / `disabled` / `hidden` |
| `stepper`           | − 數值 +                                                                                                     |
| `timer`             | 計時器（開始／暫停、加減、設定、重設）；`compact` 為小型顯示                                                 |
| `toggle` / `select` | 開關 / 下拉選單                                                                                              |
| `value`             | 唯讀數值；`big` 為大字                                                                                       |
| `custom`            | 以 `registerCustomControl(name, Component)` 註冊的自訂元件                                                   |

`label` 可以是字串、`{ key, params }` 或依狀態回傳兩者的函式。

## 5. 快捷鍵

```ts
shortcuts: [
  { keys: ['ArrowLeft'], label: { key: 'volleyball.shortcuts.point' }, group: 'score', run: point('home', 1) },
  { keys: ['KeyN'], label: { key: 'volleyball.shortcuts.next' }, group: 'game', hold: true, run: … },
]
```

`keys` 使用 `KeyboardEvent.code`（實體按鍵位置，不受輸入法影響），可加 `Shift+`、`Mod+`（Ctrl / ⌘）。`hold: true` 需長按 0.6 秒。同一個 `label` 的多個定義會在說明視窗合併成一行。

## 6. 翻譯

`i18n.ts` 以 `zh-TW` 為準，`en` 必須有完全相同的 key 與 `{參數}`（測試會檢查）。在程式中以 `volleyball.xxx` 引用。

## 7. 測試

在 `volleyball.test.ts` 用 `BoardEngine.create({ sportId: 'volleyball', … })` 建立引擎、`dispatch` 操作並檢查狀態。請涵蓋每一個 action 與邊界條件（例如 2 分差、封頂分數）。

```sh
pnpm test
```

## 8. 版面

最後用 [新增版面](./new-board) 建立顯示畫面。版面可從 `@sync-board/core/sports/volleyball` 匯入型別與輔助函式。
