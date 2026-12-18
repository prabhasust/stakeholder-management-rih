# Quickstart — F-031 Data quality, stewardship and weekly digest

**Ready for review.** A run guide that proves the feature end to end in simulated mode. Doors: `contracts/data-quality-bff.openapi.yaml`;
job: `contracts/digest-notice-job.md`; expected values: `data/synthetic/answer-key/data-quality-answer-key.json`.

## 1. Prerequisites

- Node.js `24.18.0`, npm `11.16.0` (`package.json` `engines`); `npm ci`.
- No tenant, no network (NFR-004). Pack 2.32.0 generated: `npm run generate && npm run validate && npm run reconcile`.

## 2. Start

`npm run start:local` starts the mocks, the backend, the background service and the web app in simulated mode. The
`weekly-digest-notices` job and the nine doors are served by this start (P10).

## 3. Scenarios a tester runs (expected results from the answer key)

| # | Do | Expect |
|---|---|---|
| 1 | Sign in as Ming Raghavan (Network data steward); open Care > Data quality | five tabs; "Reviews due" on "My records" lists 14; "No steward" lists 10 (TS-04, TS-14) |
| 2 | Recertify an overdue item | "Recertified. Next review: {T + period}."; the item leaves; count 13 (TS-09) |
| 3 | Sign in as Kai Yadav (S&E lead) | "All I can see" first; "No steward" 15; assign an eligible steward from the dialog (TS-04, TS-06) |
| 4 | Sign in as the hub administrator; go to `/data-quality` | the refusal page; no count (TS-03) |
| 5 | Open the `DQ-STALE-HIDDEN-CONTACT` person as a Network engager, then as a user cleared for restricted | "Stale: no confirmed contact in 60 days" for the first, no flag for the second (TS-16) |
| 6 | Play the pack's leaver change (`DQ-DIR-LEAVER`) into the identity mock through the scenario engine's directory step (F-043, as F-009's scenarios do), then send `tick` for `directory-pickup` | Rui Saeed's internal person shows "Left"; "Leaver handover" lists each of their parts (TS-12, TS-20) |
| 7 | Set the scenario clock to the digest time at T and send `tick` for `weekly-digest-notices` | one notice request per holder in the background's outbox; exact text and link; run history `manual` (TS-27, TS-32) |
| 8 | Open `/digest` as each seeded user | sections equal the answer key; a lead also sees "New interactions by role" (TS-23, TS-26) |
| 9 | On the profile page choose Email and Thursday; tick at Thursday 07:00 | the next request is for email on Thursday (TS-33) |

## 4. Sandbox checks (a person runs these; agents do not)

- The real store's role for the no-user settings read refuses every other table and column (OI-F031-02), if CR-F031-01
  option B is approved.
- RS-18's widening matches the directory-sync identity's role (OI-F014-04).
- Dataverse sets `modifiedon` on every write to the row and on no other (OI-F031-05).
- `srih_digestchoice` owner-only rule in the real store.

## 5. Commands

As `plan.md` "Commands (exact)".
