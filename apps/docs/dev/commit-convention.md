# Commit 規範

遵守 [Conventional Commits](https://www.conventionalcommits.org/)：`<type>(<scope>): <subject>`。

- type：`feat`、`fix`、`docs`、`style`、`refactor`、`perf`、`test`、`build`、`ci`、`chore`
- scope：app 或 package 名稱，例如 `server`、`index`、`core`、`ui`、`theme`、`scripts`、`docs`、`board-timer-classic`；跨範圍用 `root`
- subject：英文、祈使句、小寫開頭
- 破壞性變更：`feat(core)!: ...` 或 `BREAKING CHANGE:` footer
- 每個 commit 都要能建置與通過測試；完成一個可驗證的小單元就 commit

## 發版與更新紀錄

App 首頁的「關於」視窗會列出最近 10 個版本的更新紀錄，內容來自 `CHANGELOG.md`，只收錄 `feat`、`fix`、`perf` 的 subject，所以 subject 要寫成使用者看得懂的一句話。

1. 修改 `package.json` 的 `version`
2. `pnpm changelog`：依 git tag 重新產生 `CHANGELOG.md`，上一個 tag 之後的 commit 會列在新版本下
3. commit `chore: release X.Y.Z`，再打 tag `vX.Y.Z`

建置時會把最近 10 個版本寫成 `changelog.json`，並在 `version.json` 記下這次建置的 id；「檢查更新」比對 id 判斷伺服器上是否有新版本。
