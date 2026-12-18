# F-051 CI hand-off

`f051-theme-checks.yml` is a proposal. **A code owner must install it** under `.github/workflows/`; agents may not
write there.

It runs the unit and component tests, lint, type check, the contrast report, the browser tests (which hold the theme
checks of FR-057), the second-brand and live-mode runs, and the themed-page performance run.

Before installing:
- Compare the action versions and the Node version source with `.github/workflows/` as it is now.
- Pin actions by commit if that is the repository's rule.
- `npm run test:perf:themed` takes the longest; move it to a nightly run if pull requests become too slow.
