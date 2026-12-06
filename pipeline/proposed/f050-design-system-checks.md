# F-050 hand-off: pipeline check for a code owner to install

**Ready for review.** Feature: F-050 design system and a modern look.

## What it runs

`pipeline/proposed/f050-design-system-checks.yml` is one job with four commands. Each is a script in `package.json`.

| Command | Why |
|---|---|
| `npm run tokens:contrast` | Writes the contrast report for the package sets and the second brand and fails on a pair below its ratio (SC-001) |
| `npm run lint` | Runs `scripts/check-token-use.ts`, which fails on any colour, length or time written outside a token (SC-002) |
| `npm run test:perf:themed` | Loads every themed screen and `/design-system` 20 times and fails when under 95% finish within 3 s, or a font file is asked for (NFR-PERF-02) |
| `npm run test:e2e:mode-live` | Runs `style-guide-access.spec.ts` against a web build in live mode: the address asks for no style-guide code (TS-15, T-07) |

## What it needs

- Node and npm as in `package.json` `engines`; `npm ci`; a Chromium browser (`npx playwright install --with-deps chromium`).
- The performance and live-mode commands start the mocks and the web app themselves (simulated mode, no tenant, no internet).
- About 25 minutes for the performance run (13 pages, 20 loads each, one wait of 61 s for each user after the first, because the identity mock limits sign-ins).

## Who installs it

A code owner. Copy the file to `.github/workflows/` and, if the checks are to be required, add the job name to the branch rule (the product owner applies the rule). The build agent has written nothing under `.github/`.

## Not covered

The other mode scripts (`test:e2e:mode-sandbox`, `:mode-missing`, `:mode-unrecognised`) and the second-brand run (`test:e2e:second-brand`) are not in this job; they are in the F-050 run list in `docs/runbook-f050.md` and can be added when the job's time is agreed.
