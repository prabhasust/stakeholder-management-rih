# F-026 sandbox hand-off

For a person. Nothing here was run by the agent: it has no tenant. Mock results are early warning, not proof: the
records mock applies a copy of the access rules, and only the real store's own row security is evidence (NFR-INT-11).

The sandbox is the UST tenant, with synthetic data only and the same pack (2.17.0) loaded. CON-08's settings are in
`docs/runbook-f005.md`: `CON08_MODE=sandbox`, `CON08_SANDBOX_URL` and `CON08_REQUEST_LIMIT_PER_SECOND`. F-026 adds no
store operation, no connector and no mock; it reads issues, commitments, risks, their links, people and organisations
through CON-08 as the signed-in user.

These steps follow `quickstart.md` section 4.

## 1. Contract and fault tests: the same results as simulated mode (SIM-CON-08)

| # | Command, with the CON-08 sandbox settings | Expected result |
|---|---|---|
| 1 | `npm test -- tests/contract/record-store-f026.contract.test.ts` | Every read returns the 22 cases as the pack wrote them and hides what the access rule hides, as in simulated mode. The fault-mode cases are mock-only controls and are expected not to run against the real store |
| 2 | `npm test -- tests/system/accountability-faults.test.ts` | Same as simulated mode where the real store can be made to fail; a mode it cannot make is recorded as not run, never as passed |

The contract file starts the records mock through `tests/support/register-store-harness.ts`. Pointing that harness at
the real store is part of the sandbox run, as for the earlier CON-08 suites. Compare each result with the simulated run
recorded in `implementation-notes.md` (T011, T019) and write any difference down.

## 2. Scenarios as the matching seeded users

Run scenarios 1, 3, 4 and 8 to 11 of `quickstart.md` section 3 as the seeded users the answer key names
(`data/synthetic/answer-key/accountability-answer-key.json`, `pack.testers`). For each, record that the store's own row
security gives the same rows as simulated mode.

| Scenario | User | What to record |
|---|---|---|
| 1 Stakeholder S1, grouped by owner | `engagerGeneral` | The same rows and owner order as the key's `ACV-VIEW-ENGAGERGENERAL-STAKEHOLDER-S1` |
| 3 Role "Regulator", then "Former Liaison" | `engagerGeneral` | Only items linked in that role; `ACV-RETIRED-ROLE` for the retired role |
| 4 Board | `engagerGeneral` | Columns Open, In progress, Overdue, Closed; `ACV-COM-OVD` in Overdue |
| 8 A saved link naming S1 | `retailEngager` | "One filter could not be applied, so it was left out."; S1 never named |
| 9 Items the user may not open | `engagerGeneral` | `ACV-CANARY`, `ACV-RESTRICTED` and `ACV-HIDDEN-ONLY` absent everywhere; S3 gives the empty state |
| 10 A restricted item | `engagerOwner` | `ACV-RESTRICTED` listed with the badge; the access log holds its read. The log also holds each read of a row in a ring-fenced scope (decision 18 in `implementation-notes.md`) |
| 11 Administrator | `admin` | No "Accountability" item; a direct visit shows the shell's refusal; the doors answer 403 |

## 3. Known limit (OI-F026-04)

Scenario 2 (the organisation filter) answers 503 in sandbox until F-014's hierarchy query exists there. It is not a
failure of this hand-off; record the 503 and leave OI-F026-04 open for the architect (F-014 owner).

## Not in this hand-off

Speed is not measured here: the 95th percentile is the end-to-end pass's (WVR-PERF-01). The store-call budgets in
`plan.md` are simulated-mode numbers.
