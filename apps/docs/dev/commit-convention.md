# Commit 規範

遵守 [Conventional Commits](https://www.conventionalcommits.org/)：`<type>(<scope>): <subject>`。

- type：`feat`、`fix`、`docs`、`style`、`refactor`、`perf`、`test`、`build`、`ci`、`chore`
- scope：app 或 package 名稱，例如 `server`、`index`、`core`、`ui`、`theme`、`scripts`、`docs`、`board-timer-classic`；跨範圍用 `root`
- subject：英文、祈使句、小寫開頭
- 破壞性變更：`feat(core)!: ...` 或 `BREAKING CHANGE:` footer
- 每個 commit 都要能建置與通過測試；完成一個可驗證的小單元就 commit
