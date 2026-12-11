# Quickstart — validate F-035 (simulated mode)

**Ready for review.** A run guide, not an implementation. Detail lives in `contracts/` and `data-model.md`.

## Prerequisites

- Node.js `24.18.0`, npm `11.16.0` (`package.json` `engines`); no tenant, no internet.
- `npm ci`, then `npm run generate` (pack 2.27.0 with the activity cases; the number is the next free minor at the merge, DEC-F035-08), `npm run validate`, `npm run reconcile`.

## Scenarios

| # | Run | Expected |
|---|---|---|
| 1 | `npm test -- tests/contract/activity-bff-contract.test.ts` | contract parses; RDC-01 to RDC-13 clean (TS-01) |
| 2 | `npm run start:local`, then open `https://localhost/feed` as the key's feed user | "Activity feed" under My work; items newest first equal the key; filters stated in words (Story 1) |
| 3 | Open a person the user does not follow; choose "Follow"; open `/feed/following` | button reads "Following"; the person is listed; "Stop following" removes it (Story 2) |
| 4 | Choose "Mention a colleague" on a record; pick the key's colleagues incl. one in another scope; "Send" | "Sent to …" and "The mention can't be sent to <name>."; the reached colleague's "Mentioned" filter lists it (Story 3) |
| 5 | Mark a colleague's item "Noted"; sign in as its author | the author sees "Noted by <name>, <date>"; a third user sees only their own mark (Story 4) |
| 6 | Open a commitment's "Activity" tab | its history and overdue system entry; no "Follow" (Story 5) |
| 7 | `npm test -- tests/system/access-probe-activity.test.ts tests/security/activity-` | no record outside scope; canaries stay in scope (Story 6) |
| 8 | `npm test -- tests/integration/activity-pack.test.ts` | every FR-029 case and key entry; two builds identical (Story 7) |
| 9 | `npm run test:perf:activity` | quick loads within 3 s; planted delay caught (NFR-001, WVR-PERF-01) |

## Sandbox (a person only)

Set CON-08 to sandbox against the UST tenant and run `npm test -- tests/contract/record-store-f035.test.ts` with the
same expectations as simulated mode. Check OI-F035-02 (tables created; party-only row security; no update or delete on
`srih_activities` and `srih_mentions`). The agent never runs this.

## As built (T081, 11 Dec 2026)

- Scenario 2 holds as written: "Activity feed" is listed under My work for the six business roles (CR-F035-05 A and B,
  DEC-F035-COORD-01); `tests/e2e/activity-feed.spec.ts` opens it from the navigation. **Observed.**
- Scenario 9 (`npm run test:perf:activity`) is **deferred** under WVR-PERF-01 (DEC-F035-COORD-03): the spec file
  `tests/performance/activity-pages.perf.ts` exists and has not been run in this feature.
- Scenarios 1, 7 and 8 were run as `npm test` over the named files; all passed on 11 Dec 2026. **Observed.**
