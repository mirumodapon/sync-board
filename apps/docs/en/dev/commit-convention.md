# Commit convention

Follow [Conventional Commits](https://www.conventionalcommits.org/): `<type>(<scope>): <subject>`.

- type: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`
- scope: the app or package name, e.g. `server`, `index`, `core`, `ui`, `theme`, `scripts`, `docs`, `board-timer-classic`; `root` for repo-wide changes
- subject: English, imperative mood, lower case
- breaking changes: `feat(core)!: ...` or a `BREAKING CHANGE:` footer
- every commit builds and passes tests; commit each small verifiable unit
