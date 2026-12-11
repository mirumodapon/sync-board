# Commit convention

Follow [Conventional Commits](https://www.conventionalcommits.org/): `<type>(<scope>): <subject>`.

- type: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`
- scope: the app or package name, e.g. `server`, `index`, `core`, `ui`, `theme`, `scripts`, `docs`, `board-timer-classic`; `root` for repo-wide changes
- subject: English, imperative mood, lower case
- breaking changes: `feat(core)!: ...` or a `BREAKING CHANGE:` footer
- every commit builds and passes tests; commit each small verifiable unit

## Releases and the changelog

The About dialog on the app's home page lists the changes of the last 10 versions. They come from `CHANGELOG.md`, which takes only `feat`, `fix` and `perf` subjects, so write those as one sentence a user understands.

1. Set `version` in `package.json`.
2. `pnpm changelog`: rewrites `CHANGELOG.md` from the git tags; commits since the last tag go under the new version.
3. Commit `chore: release X.Y.Z`, then tag `vX.Y.Z`.

The build writes the last 10 versions to `changelog.json` and records its build id in `version.json`; Check for updates compares ids to tell whether the server has a newer build.
