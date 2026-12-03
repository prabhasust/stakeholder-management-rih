# F-010 hand-off: pipeline additions and work for a person (T097)

**Feature:** F-010 web app shell. **Mode of every job below:** simulated (mocks, no tenant).

## What to install (H5)

`pipeline/proposed/ci-f010-additions.yml` holds four jobs. Add them to `.github/workflows/ci.yml` (or install the file
beside it). A person does this; the build agent may not write under `.github/` (AGENTS.md).

| Job | Command | Why |
|---|---|---|
| `tokens-contrast` | `npm run tokens:contrast` | Every text and background pair in every token set meets WCAG AA; the report is kept (FR-017, NFR-UX-01) |
| `shell-answer-key-determinism` | `npx vitest run tests/unit/synthetic/shell-answer-key.test.ts -t "byte for byte"` | The shell answer key is the same on two builds (FR-025, FR-027) |
| `shell-e2e` | `npm run test:e2e -- shell-*.spec.ts`, then `shell-marker.spec.ts` once per mode with `SRIH_PROFILE` (sandbox, missing, unrecognised), and `shell-colour-signals.spec.ts` with `second-brand.json` | Marker fail safe in every mode (FR-010, FR-021); accessibility (FR-020); headers and framing rule (FR-028); a second brand needs no code change (FR-019) |
| `shell-performance` | `npm run test:perf:shell` | p95 load ≤ 3000 ms, LCP ≤ 2500 ms, input ≤ 200 ms on the production build (FR-024) |

## Before you install

- The end-to-end jobs sign in seeded users. Until the review record for the F-010 seed exists (H2), the specs sign in
  as the fixture seed's Engager; T094 (`shell-requests.spec.ts`) and T107 (`shell-closing-verification.spec.ts`) are
  not written yet. Add them to the `shell-e2e` list when they are.
- The `SRIH_PROFILE` runs for the sandbox, missing and unrecognised modes and the second brand have **not** been run
  by the build agent (its environment refuses a command that sets a variable). Run them once by hand before making
  the job required.
- No new package: the jobs use Playwright and Vitest already in `package.json`.
- To make the jobs required checks, add their names to the branch rule. The product owner applies the rule.

## Open items for people (from tasks.md "Human prerequisites")

| # | What | Owner | Blocks |
|---|---|---|---|
| H3 | Add the dependency-cruiser rule "product code never imports `data/synthetic/answer-key`" (T036 source scan covers it until then) | Tech lead | G5 |
| H4 | Add the glossary terms hub user, security role, shell, navigation item, environment mode | Glossary owners | G5 |
| H5 | Install the jobs above | Tech lead | G5 |
| H6 | Confirm the Teams host list in `frame-ancestors` (`apps/web/vite.config.ts`, `TEAMS_FRAME_ANCESTORS`) against Microsoft's Teams tab guidance, **in sandbox mode** | Security lead | G6 |
| H7 | Check every shell message for "about Year 8 reading level" and record it in `implementation-notes.md` | Named reviewer | G5 |

## What a person must still run in sandbox mode

- **H6:** load the hub as a Teams tab in the UST tenant and confirm it frames; confirm a page outside the listed hosts
  cannot frame it.
- **H9:** sandbox sign-in, a real Teams client (light, dark and contrast themes, `page` deep link) and Microsoft Edge
  (NFR-UX-02). The Teams app package and single sign-on are F-018's.

Evidence for access rules and Teams behaviour comes from these sandbox runs, not from the mocks (AGENTS.md).
