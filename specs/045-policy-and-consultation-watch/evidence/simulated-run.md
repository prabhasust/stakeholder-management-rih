# F-045 evidence: a simulated run of the policy and consultation watch

**Ready for review.** This is **simulated early warning** only (NFR-INT-11, SIM-PRN-09). It reports runs of the watch read job, the doors and
the web screens against the feeds mock (CON-15, SYS-013), the portal mock (CON-16, SYS-023) and the records mock (CON-08), in simulated mode,
with synthetic data. Nothing here was run against a client system, a tenant or a real service.

## What was run (Observed, 2026-12-18)

| Check | Result | Files |
|---|---|---|
| Source that struggles: throttled, timeout, unavailable | Nothing stored, read position unchanged, attempt and category stored, one alert, the list says the latest read failed; after recovery every missed item stored once | `tests/integration/policy-watch/job-faults.test.ts` (6 tests) |
| Bad data and duplicates | Good items stored, malformed one absent, one alert for each rejected element; a doubled reply stores each item once | `job-bad-data.test.ts` (4 tests) |
| Source not on the list | Refused before any request; the feeds and portal logs hold no new entry; no hub table gains a row; the refusal is in the job's operational log only, with service identity, time, target, operation, outcome and reason | `job-unapproved-source.test.ts` (3 tests) |
| Administrator adds a source not on the list | 400 naming `value`, list unchanged, one `refused` entry with `door=sourceNotApproved`; a list of allowed sources still saves | `admin-source-list.test.ts` (6 tests) |
| Live and sandbox | Refused at the start, with F-037's reason (SIM-SBX-03 for sandbox); no job is made | `mode.test.ts` (8 tests) |
| What leaves the hub | Across a full run, only `org`, `since`, `status` and `limit` and one receipt id in a receipt's path reached the mocks; no body, no person name, no hub record id | `tests/security/policy-watch-outbound-fields.test.ts` (6 tests) |
| The hub never lodges | The port has no write operation; the portal log holds reads only; no screen offers to lodge | `tests/security/policy-watch-no-lodging.test.ts` |

In all, 37 tests of those seven files passed in one run (Observed).

## What this evidence cannot prove

- The format, limits and processing location of **real public sources** and portals (SIM Q7, OI-F045-SRC). The mocks follow the specification, not a real feed.
- Whether a real portal lets a **service identity read** a receipt lodged by a person (CON-16 section 10).
- **Real Dataverse** enforcement of the watch rules RS-W1 to RS-W5 (DEC-F005-02): the records mock applies a copy of them, which is early warning, never proof.
- Evidence for access rules, AI behaviour and report security comes from real services (AGENTS.md, "Connectors and mock services").

## Not covered by this file

- The store-request budgets of T-SPEED-02 and T-SPEED-05: the budget cases fail on the list (14 requests against a plan budget of 10, one more than before the list read the read position for its health line); this is the T058 CONFLICT in `implementation-notes.md` and needs a person's ruling.
- A started system (`startSystem`): it needs the GEN-035 identity review record, which a person writes (T035). The administrator's list is therefore tested through F-034's real settings door run in process over the records mock.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/045-policy-and-consultation-watch/test-strategy.md` | working copy of the feature branch | not computed |
| `specs/045-policy-and-consultation-watch/tasks.md` | T081 to T093 | not computed |
