# G6 pack — F-016 interaction history — convergence, second pass — prepared by agent for human review

**Blocked.** F-016 has not converged. No critical gap. Open: T045 and T057 from the first pass, and 11 new tasks
(**Phase 16, T062 to T072**: 2 high, 7 medium, 2 low).

Stage: converge (B09), 2026-12-08. The agent approves nothing. No commit, push or pull request.

## 1. What you are approving

Nothing yet. These are the files to read.

| File | SHA-256 (12) | Note |
|---|---|---|
| `specs/016-interaction-history/spec.md` | `5e899892bce6` | Unchanged |
| `specs/016-interaction-history/plan.md` | `5e1481453895` | Changed since G3 (G4 answer Q1) |
| `specs/016-interaction-history/tasks.md` | `f68f75b9f586` | Phase 16 appended; G4 is now stale |
| `specs/016-interaction-history/uat.md` | `6b8c612c4320` | Updated draft; people run it |

## 2. Summary

- The first pass's critical gap (removed interactions readable by older routes) is fixed. 19 of its 21 tasks are ticked.
- A save the hub could not confirm can create the same interaction twice when sent again (T062).
- After a save conflict, **Reload** throws away what the user typed and keeps the old message (T063).
- Retry and message faults remain on restore, remove and the form (T064, T065, T067, T068).
- The test suite is green apart from two files that need ports another process holds. Browser tests were not run.

## 3. Trace coverage

`check_traceability.py --feature 016 --stage implement`: passed (Observed). It shows that a test names each ID, not that
the requirement is met. "Met" below means met in simulated mode.

| Result | Requirements |
|---|---|
| Met | FR-001 to FR-010, FR-012, FR-016, FR-018, FR-020, FR-022, FR-024 to FR-027, FR-029 to FR-034; SC-001, 002, 004, 006 to 009, 012 |
| Partial | FR-011 (T066); FR-013 (T057); FR-014 (waits on DEC-F016-07); FR-015 (T067); FR-017 (T062 to T065); FR-019, FR-021 (T045); FR-023 (calendar events, DEC-F016-09); FR-028 (T063, T067, T068); FR-035 (T064, T065); SC-003 (T045); SC-005 (T062); SC-011, 013 (T070; T064, T065); NFR-002 (reading level not reviewed); NFR-003 (no secret scan); NFR-PERF-10 (T069) |
| Not re-measured | NFR-001, SC-010 (the builder's earlier run passed; the owner's standing rule defers long speed runs to one end-to-end pass) |
| Missing | none as a whole requirement |
| Extra | none found |

| Story | Acceptance scenarios not fully met (others met in simulated mode) |
|---|---|
| 3 | sc. 1 form choices (T057), sc. 6 (T062), sc. 9 (T063) |
| 4 | sc. 6 (T045) |
| 6 | sc. 1 and 5 for calendar events (DEC-F016-09) |
| 11 | retried restore and switching between the two actions (T064, T065) |

## 4. Review results

No E-review was started by a person. Two read-only reviewer subagents assessed the backend, and the screens and tests.
"Verified" means this agent read the code; none of these faults was reproduced by running it.

| Sev | Task | Finding | Agent check |
|---|---|---|---|
| High | T062 | A create retried after an unknown outcome makes a second interaction (new random id, reply not kept) | verified |
| High | T063 | Reload after a conflict overwrites typed values; message stays (F-013 FR-026) | verified |
| High | T045 (open) | A link the editor cannot read is not counted and its date is not moved | builder's record; not re-checked |
| Medium | T057 (open) | All teams and levels offered; waits on CR-F016-08. The save door refuses wrong ones | builder's record |
| Medium | T064 | A retried successful restore answers 400 | verified |
| Medium | T065 | Soft delete and Archive can share one retry key | verified |
| Medium | T066 | Several access-log entries per request; the plan says one | verified in part (one write per store read) |
| Medium | T067 | Held roles show "(retired)" while the list loads or after it fails | verified |
| Medium | T068 | Long subject is told "Subject is needed."; refused topic marks no field | verified |
| Medium | T069 | Organisation page at 300 people: 41 store reads, planned 14 | builder's measurement; not re-run |
| Medium | T070 | Some reads and cases can pass without proving anything | verified |
| Low | T071 | Restore `If-Match` and entry-kind `choices` differ from the contracts | verified in part |
| Low | T072 | Release notes omit the internal-only exception; one test change not listed | verified |

Rejected: "a failed log write does not always refuse the read" (F-013 FR-032, which FR-011 follows, allows F-006's held
entry for general records); "a repeat after losing the right is refused" (F-013 FR-024 requires that).
Not turned into tasks, not checked: opening a removed interaction logs a read before answering "not found"; one
source-choice test returns early because no seeded user lacks a role.

## 5. Decisions and open questions

| # | Question | Owner | Agent's suggestion |
|---|---|---|---|
| Q1 | T045: how are links the editor cannot read counted? It needs a record-store rule or a service identity | security lead, tech lead | A record-store rule, so no new identity |
| Q2 | Approve CR-F016-08 (one added reply field) for T057? | tech lead | Approve |
| Q3 | T069: raise the figure, lengthen F-005's address limit, or read by date and filter? | tech lead | Accept a higher figure for large organisations for now, and measure at F-036 |
| Q4 | T066 may need a change to F-006's shared read code. Change it, or change FR-011 and the plan? | security lead | Decide before the implement run |
| Q5 | G4 says the F-009 test compares with the test clock; the code compares with the real clock. Is that acceptable? | tech lead | Accept, and correct the record (T072) |
| Q6 | DEC-F016-07, -09, -12 and CR-F016-06 | product owner | Before release |

## 6. Changes since last approval

- G3 is STALE for `data-model.md`, `plan.md`, `research.md`, `threat-model.md`,
  `contracts/interaction-answer-key.schema.json` and `contracts/interaction-bff.openapi.yaml` (Observed). Approved tasks
  or the G4 answers called for these edits, so convergence carried on. Please re-approve at the code gate.
- G4 is stale because Phase 16 was appended.
- The builder raised the time limit of `records-offline.test.ts` from 600 s to 1200 s. Please review it.
- Other features' contracts and tests changed during build; see `implementation-notes.md`.

## 7. Agent self-check

All Observed on 2026-12-08, simulated mode, unless marked.

| Check | Result |
|---|---|
| build (foundation validation), lint, type check | passed |
| `npm test`, full run (28 minutes) | 736 of 748 files passed, 12 failed |
| the 12 failed files, run one at a time | 10 passed; `start-command` and `tls-web-dev-server` fail: ports 3000 and 5173 in use |
| browser tests | **not run** (same ports) |
| performance | **not run** |
| secret scan | **not run** (`gitleaks` not installed) |
| residency, Graph scopes, baseline hashes, traceability | passed |

Inferred: the other 10 first-run failures were time limits under load. The three offline wrapper tests are close to or
over their limits in a full run, so a full run is not reliably green.

**Mode: simulated only.** Mock results are early warning, never proof (NFR-INT-11). A person must still run in sandbox:
access rules for drafts, removal, scope and column security (including that keyword search cannot match a hidden
column); the CON-08 list options, change sets and restore (OI-F016-01, -02); "View source" for mail and documents, after
the on-behalf-of exchange (OI-F017-03); performance on the real store.

Also open for a person: RC-F016-RL reading level; OI-F016-08; installing `pipeline/proposed/ci-f016-additions.yml`; the
pack version at the rebase (G4 notes).

Written by this run: Phase 16 of `tasks.md`, `uat.md`, this pack. No code or human-owned file edited. A test run changed
`test-results/register-duplicate-timing.json`; it was put back. The untracked `test-results/interaction-store-calls.json`
was there before this run and is left. No stop event. No injection suspect.

## 8. Recommendation (the agent's, not a decision)

**Do not approve G6.** Answer Q1 to Q4, run `/speckit-implement` for T045, T057 and T062 to T072 (T062 and T063 first),
then converge again.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/016-interaction-history/spec.md` | G2-approved | `5e899892bce6` |
| `specs/016-interaction-history/plan.md` | as on this branch | `5e1481453895` |
| `specs/016-interaction-history/tasks.md` | with Phase 16 | `f68f75b9f586` |
| `specs/016-interaction-history/implementation-notes.md` | as on this branch | `3c9f35c69a1b` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
