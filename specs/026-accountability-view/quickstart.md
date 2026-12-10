# Quickstart — validating F-026 Accountability view

**Ready for review.** A run guide, not an implementation. Doors: `contracts/accountability-bff.openapi.yaml`.
Identifiers and cases: `data-model.md`. Tests: `test-strategy.md`.

## 1. Prerequisites

- Node.js `24.18.0`, npm `11.16.0` (`package.json` `engines`).
- No tenant, no internet, no secret. Simulated mode only (decision 2).

## 2. Build the pack and start the system

```bash
npm ci
npm run generate      # pack 2.17.0 with the 22 ACV-* cases and accountability-answer-key.json (answer key first)
npm run validate
npm run reconcile     # Local pack counts still within 5%
npm run start:local   # one start command: web app, backend-for-frontend, records mock
```

Expected: `data/synthetic/generated/accountability-generation-log.json` lists `accountability-answer-key` before
`accountability-items`; reconcile reports every row within tolerance.

## 3. Scenarios (simulated mode)

| # | Do | Expect | Test |
|---|---|---|---|
| 1 | Sign in as `engagerGeneral`; open **Engagement → Accountability**; choose stakeholder S1 (person) | One screen lists S1's open items grouped by four owners, names in order, no number in any owner heading; "Overdue" then "Due soon" first in their groups | TS-06 |
| 2 | Choose the organisation of S1 | `ACV-ORG-PEER` and `ACV-TWO-PEOPLE` added; `ACV-TWO-PEOPLE` once | TS-07 |
| 3 | Role filter "Regulator", then "Former Liaison" | Only items with a link in that role; `ACV-RETIRED-ROLE` for the retired role | TS-07 |
| 4 | Switch to **Board** | Columns Open, In progress, Overdue, Closed; Closed shows "Closed items are not included."; `ACV-COM-OVD` in Overdue | TS-09 |
| 5 | "Include closed items" | Closed column holds `ACV-ISS-CLOSED`, `ACV-COM-DONE`, `ACV-RSK-CLOSED`; `ACV-COM-CANC` on no column but in the list | TS-09 |
| 6 | Clear the stakeholder; board shows "Show all <n> in the table" on Open (the `COM-PAGE-*` items) | 25 cards, then the button; it opens the board's table for the Open column with the same status; the rows opened equal the n shown | TS-09 |
| 7 | Try to drag a card; send `PUT /api/v1/accountability/board` | No drag handle; 404 and nothing changed | TS-10 |
| 8 | Sign in as `retailEngager`; open a saved link with `stakeholder=<S1>&stakeholderKind=person` | "One filter could not be applied, so it was left out."; `ACV-CANARY` listed; S1 never named | TS-08 |
| 9 | As `engagerGeneral`, look for `ACV-CANARY`, `ACV-RESTRICTED`, `ACV-HIDDEN-ONLY`; choose S3 | Absent everywhere; S3 gives the empty state with no number | TS-04 |
| 10 | As `engagerOwner`, open S1 | `ACV-RESTRICTED` listed with the badge; the access log holds its read | TS-12 |
| 11 | Sign in as `admin` | No "Accountability" item; a direct visit shows the shell's refusal; the doors answer 403 | TS-11 |
| 12 | Set the records mock to each fault mode and open the view | Busy or error words with "Try again"; nothing shown twice | TS-15 |

## 4. Sandbox (a person runs this; not the agent)

In the UST tenant, with CON-08 in sandbox mode and the same pack loaded:
1. Run the F-026 contract and fault tests in sandbox mode; the results must equal simulated mode (SIM-CON-08).
2. Run scenarios 1, 3, 4, 8 to 11 as the matching seeded users; record that Dataverse's own row security gives the
   same rows (the mock is early warning only, NFR-INT-11).
3. Known limit: scenario 2 (organisation) answers 503 until F-014's hierarchy query exists in sandbox (OI-F026-04).

## 5. Commands for the checks

| Check | Command |
|---|---|
| Build | `npm run build` |
| Tests (all Vitest) | `npm test` |
| This feature's Vitest suites | `npm test -- tests/contract/accountability tests/system/accountability tests/security/accountability tests/integration/accountability tests/unit/accountability apps/web/src/features/accountability` |
| Lint | `npm run lint` |
| Type check | `npm run type-check` |
| Security scan | `npx vitest run tests/security/foundation-scan.test.ts` and `gitleaks detect --source . --config .gitleaks.toml --no-banner` (`not run` with the reason if gitleaks is absent) |
| Access probe | `npm run probe` |
| Browser specs | `npx playwright test --config tests/e2e/playwright.config.ts accountability-` (full `npm run test:e2e` in the G5 round only, WVR-E2E-01) |
| Speed (quick) | `npm run test:perf:accountability` (**new script**: `playwright test --config tests/performance/playwright.accountability.config.ts`) |
| Web API types | `npm run generate:api-types`, extended with `openapi-typescript specs/026-accountability-view/contracts/accountability-bff.openapi.yaml -o apps/web/src/features/accountability/accountability-types.ts` |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/026-accountability-view/spec.md` | G2-approved | `8278dd7878a7` |
| `package.json` (scripts, engines) | as on this branch | `8403109c3e00` |
| `data/synthetic/config/pack.json` | 2.16.0 (before this feature) | `f94ceb429b18` |
| `governance/decisions/WVR-E2E-01-full-test-runs.md` | in force | `6a84320bc91a` |
