# Quickstart: validate F-022 in simulated mode

**Prerequisites**: Node.js 24.18.0, npm 11.16.0, `npm ci` done; no tenant, no internet needed (NFR-004).

| Step | Command | Expected |
|---|---|---|
| 1 | `npm run generate` | Pack at the new version (DEC-F022-02); `answer-key/message-library-answer-key.json` and its log written before the items; seeds re-derived |
| 2 | `npm run generate` again, then `git status --porcelain data/synthetic` | No change (two builds identical, FR-031) |
| 3 | `npm run validate` and `npm run reconcile` | 0 safety problems (incl. SAF-F022-01); Local counts within 5% |
| 4 | `npm run build`, `npm run lint`, `npm run type-check` | Pass |
| 5 | `npm test` | All suites pass, including T-ISS-*, T-LIB-*, T-APR-*, T-DRF-*, T-REL-01, T-RET-01, T-ENG-01, T-TAMPER-01, T-CON-*, T-PACK-* (`test-strategy.md`) |
| 6 | `npm run start:local` | Issues and Library appear in navigation; `/issues` and `/positions` open |
| 7 | `npm run probe` | Every F-022 door that returns records is run; 0 leaks |
| 8 | `npm run test:e2e` | Screens, axe, keyboard, showcase step 7 by hand, quick speed checks |

## Raise an issue from a large meeting (FR-008)
As an Engager, open the seeded meeting with more than nine people and start a new issue from it. Expected: the issue
page lists the meeting and every person with their role.

## Showcase step 7 by hand (FR-027)
Sign in (simulated) as the pricing position's named approver (`SEED-USER-005`); open the library, filter "In review",
open the pricing position: v4 "In review — not approved", v3 with the approved mark. **Return** with a comment. Sign in
as the owner: the comment shows; **Submit**. Sign in as the approver: **Approve**. Expected: v4 approved mark,
"Version 4", v3 "Not current" in history, next review date three months on. The same steps play from
`tests/scenarios/showcase/step-7-position-approval.yaml` through the scenario engine (T-STEP7-01).

Contracts: `contracts/issues-positions-bff.openapi.yaml`, `contracts/record-store-delta.md`. Data:
`data-model.md`.
