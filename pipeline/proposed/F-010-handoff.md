# F-010 hand-off: pipeline additions and work for a person (T097)

**Feature:** F-010 web app shell. **Mode of every job below:** simulated (mocks, no tenant).

## What to install (H5)

`pipeline/proposed/ci-f010-additions.yml` holds four jobs. Add them to `.github/workflows/ci.yml` (or install the file
beside it). A person does this; the build agent may not write under `.github/` (AGENTS.md).

| Job | Command | Why |
|---|---|---|
| `tokens-contrast` | `npm run tokens:contrast` | Every text and background pair in every token set meets WCAG AA; the report is kept (FR-017, NFR-UX-01) |
| `shell-answer-key-determinism` | `npx vitest run tests/unit/synthetic/shell-answer-key.test.ts -t "byte for byte"` | The shell answer key is the same on two builds (FR-025, FR-027) |
| `shell-e2e` | `npm run test:e2e -- shell-`, then `npm run test:e2e:mode-sandbox`, `test:e2e:mode-missing`, `test:e2e:mode-unrecognised` and `test:e2e:second-brand` (each sets `SRIH_PROFILE` itself) | Marker fail safe in every mode (FR-010, FR-021); accessibility (FR-020); headers and framing rule (FR-028); a second brand needs no code change (FR-019) |
| `shell-performance` | `npm run test:perf:shell` | p95 load ≤ 3000 ms, LCP ≤ 2500 ms, input ≤ 200 ms on the production build (FR-024); also runs the framing-header spec on the preview server |

## Before you install

- The end-to-end jobs sign in seeded accounts from the reviewed seed (H2 done, GEN-005 approved), picked by role with
  `tests/helpers/shell-users.ts`. All `shell-*.spec.ts` files are written, `shell-requests.spec.ts` (T094) and
  `shell-closing-verification.spec.ts` (T107) included.
- The profile runs for the sandbox, missing and unrecognised modes and the second brand pass (convergence feedback 2,
  Observed by the build agent with the four npm scripts). In the three non-simulated modes the sign-in fails closed
  against the mocks, so those runs check the pages reachable without signing in and skip the signed-in cases with a
  reason; see `specs/010-web-app-shell/implementation-notes.md`, "Convergence feedback 2".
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
  **Note for H6 (T112, decided in convergence feedback 1):** the local dev server sends the same
  `Content-Security-Policy: frame-ancestors` header as the preview server, on purpose. **Reason:** parity, so the header
  test (`tests/e2e/shell-headers.spec.ts`) runs against both servers (`npm run test:e2e` on dev, `npm run
  test:perf:shell` on preview), and a change to the host list is seen on both. One constant, `TEAMS_FRAME_ANCESTORS` in
  `apps/web/vite.config.ts`, holds the list for both. The hosted site's header is F-011's.
- **H9:** sandbox sign-in, a real Teams client (light, dark and contrast themes, `page` deep link) and Microsoft Edge
  (NFR-UX-02). The Teams app package and single sign-on are F-018's.

Evidence for access rules and Teams behaviour comes from these sandbox runs, not from the mocks (AGENTS.md).
