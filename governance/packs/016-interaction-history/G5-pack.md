# G5 pack — F-016 interaction history and the timeline building block — prepared by agent for human review

**Ready for review** after PR feedback 2. The full test run and the browser tests pass (section 7). It cannot merge
yet: F-051 must merge first, then F-016 rebases to pack 2.12.0. One task is open (T069: the store-call figure for very
large organisations), and CR-F016-09 stays Proposed for the architect and security lead (OI-F016-21).

## 1. What you are approving

The change on branch `sdd/F-016` against `560edd6` (about 390 files; much of it is generated synthetic data). The
branch holds only the driver's snapshot commits. No pull request was opened (`prompts/implement-guardrails.md`).

Documents changed after their approval, to re-approve (SHA-256, first 12):

| File under `specs/016-interaction-history/` | Hash |
|---|---|
| `plan.md` | 5e1481453895 |
| `data-model.md` | bcb85a320c3d |
| `research.md` | 6905e0848cf8 |
| `threat-model.md` | 43040751c157 |
| `test-strategy.md` | 745157209da8 |
| `nfr-verification-plan.md` | 730efd4b9b1e |
| `contracts/interaction-bff.openapi.yaml` | 8b321ef30e59 |
| `contracts/interaction-answer-key.schema.json` | c8a2174bfa99 |
| `contracts/timeline-building-block.md` | ee0198535721 |
| `contracts/interaction-screens-ui.md` | 0769dd6cbd68 |
| `contracts/record-store-hidden-links.openapi.yaml` (new) | ca0464e9a052 |
| `checklists/open-items.md` | b444f88b4e35 |
| `tasks.md` (ticks and added tasks since G4) | 064602a4f285 |

Other features' contracts changed (code owners): F-005 `record-store-webapi.openapi.yaml` (now 1.4.0) and
`records-seed.schema.json`; F-006 `access-answer-key.schema.json`; F-009 `access-change-answer-key.schema.json`;
F-014 `register-bff.openapi.yaml`; F-048 `local-pack.schema.json`. Other features' tests that changed are listed in
`implementation-notes.md`.

## 2. Summary

- A timeline on person and organisation pages, with filters, that later features can add entry kinds to.
- Log, edit and confirm an interaction; view its source; soft delete, archive and restore; types and topics as settings.
- 13 backend doors, access rules for drafts and removal, and synthetic pack 2.8.0.
- 71 of 72 tasks are ticked (T069 is open).
- PR feedback 1: what changed and why is in the "PR feedback 1" section of `implementation-notes.md`. The main points:
  hidden fields are refused on write; a repeated send cannot create twice; a confirm or date change is refused when it
  involves people the editor cannot see; Reload keeps typed values; one access-log entry for each read request; the form
  offers only the user's own teams and levels.
- PR feedback 2: outside simulated mode the hidden-link question is not asked, so confirm and date change are refused
  there; Reload says more about what saving replaces, and is offered when a change could not be confirmed; two keyboard
  focus fixes; stronger tests; the temporary measurement test is deleted. The intermittent failure of the last pack is
  explained and fixed: a scheduled sync added synthetic internal people during the test.
- Test time limits raised (they only stop hung runs; no assertion changed): the offline run's per-test limit to 30 s,
  and the F-016 fault-mode cases to 30 s. A person should agree.
- How to read the code: the "How to read this change" sections of `specs/016-interaction-history/implementation-notes.md`.

## 3. Trace coverage

`check_traceability.py --feature 016 --stage implement` passed (Observed): no requirement without a task or a test.
It shows that a test names each ID, not that the requirement is fully met; see section 4.

## 4. Review results and what is not met

The independent review, pass 2 (`specs/016-interaction-history/reviews/pr-review.md`), found nothing blocking. The
changes made since then, for its "worth fixing" items, have not been reviewed independently.

| # | Gap | Effect | Decision needed |
|---|---|---|---|
| 1 | CR-F016-09 (ADR-F016-09): the record store gains a yes or no question, "are there links you may not read?", which needs an elevated read inside the store | Simulated mode only. In sandbox and live no call is made, and confirm and date change are refused as unavailable (OI-F016-21) | Architect and security lead; not delegated |
| 2 | `hiddenFields` in the CR-F016-08 reply | The form hides boxes the user may not write | Confirmed at PR gate pass 2 |
| 3 | An organisation with 300 visible people takes 41 store calls for its first page, budget 14 (NFR-PERF-10; T069, Observed 8 Dec). Its filter choices fell from 75 calls to 29 | Slow for very large organisations | Left to the end-to-end speed pass (WVR-PERF-01, record pending) |
| 4 | Calendar-event sources cannot be opened (DEC-F016-09 and CR-F016-06 open) | The screen says the original can't be opened | Product owner (left to release) |
| 5 | gitleaks not run: the project has no npm script for it | Secret scan is the foundation test only | Run it before merge |
| 6 | Speed was last measured at T036, before the later changes | Page times are not proven | The same end-to-end speed pass |
| 7 | The document store gives one reply for a removed and a hidden file | The owner who has lost access is told "The original is no longer available." | Confirm |
| 8 | The change history does not say which topic was added or removed | FR-017 may need it | Product owner |
| 9 | A draft with no people is on no timeline (OI-F016-20) | Its owner cannot find it again from the screens | Product owner |
| 10 | F-006 changes: one log entry for a request (table `several_tables`), a record query by id only, keyword search skips hidden fields. Not checked: whether the record search door has the same hidden-summary gap | Another feature's code | F-006 owner (OI-F016-22) |
| 11 | Screens do not yet follow the owner's timeline pattern | As ruled at G4 Q6: F-051 task T028 restyles after F-016 is on the base | None now |

## 5. Assumptions and open questions

Every assumption is under the "Decisions taken by default" headings in `implementation-notes.md`. Look at these first:

| Assumption | Owner |
|---|---|
| A restore is accepted without `If-Match`; the contract now says it is optional there | tech lead |
| A new interaction's ids come from the caller and the `Idempotency-Key` | tech lead |
| A type code once listed can only be retired, never removed | product owner |
| 20 people are read per query, where CR-F016-03 part D says 100 (see gap 3) | tech lead |
| The interaction page uses F-013's record header, not the whole record page | UI owner |
| A bad value of a known timeline filter is named as `filters.<name>` | tech lead |
| RS-20 (another user's draft is hidden) is kept in the records mock | F-005 owner |

Also open: at the rebase F-016 takes the next free pack version and the synthetic-data reviews are drafted then;
OI-F016-01, -02, -08; OI-F017-03; sandbox runs; reading level check RC-F016-RL (yours to mark); installing
`pipeline/proposed/ci-f016-additions.yml`.

## 6. Changes since last approval

The documents in section 1. `check_gate.py --gate G4` (Observed, 8 Dec) reports G3 stale for the plan, data model,
research, threat model and four contracts (interaction answer key, interaction BFF, screens, timeline building block),
and G4 stale for `tasks.md`. The screens contract is new in this list: one line records Reload after an unknown outcome
(PR feedback 2).

## 7. Agent self-check

Observed on 8 Dec after PR feedback 2, simulated mode. Mock results are early warning, never proof.

| Check | Result |
|---|---|
| build, lint, type check, `validate`, `reconcile` | passed |
| `npm test` | passed: 756 of 756 files, 6885 tests, 19 skipped, 4 todo |
| browser tests, all features | 367 passed, 3 skipped |
| performance | not run (gap 6) |
| residency, Graph scopes, traceability | passed |
| secret scan | foundation scan passed in `npm test`; gitleaks not run |

The `npm test` result is the fifth full run of this round. Each of the first four had one or two failures, all inside the
offline wrapper or on Vitest's 5 s default while the computer was busy: three different tests passed that default
(an F-014 sync case, a hosting template case, an F-016 fault-mode case). The limits in section 2 deal with the first and
third. The hosting template case failed once, passed alone and in the later runs, and was not changed.

No human-owned file was edited. No injection suspect.

**Before committing:** commit the deletion of `test-results/debug-t016.txt`. It reached the base with F-014's merge and has
come back after being deleted before (Inferred: the snapshot job restores that folder). The other three files there are as
committed.

## 8. Recommendation (the agent's, not a decision)

Hold, as PR gate pass 2 decided, until F-051 merges and F-016 is rebased to pack 2.12.0. Then run the whole suite and the
browser tests again, run gitleaks, and return to this gate. Gap 1 stays with the architect and security lead. T069 stays
open until the end-to-end speed pass or an approved change to the figure.

## Sources used

As `specs/016-interaction-history/plan.md` "Sources used"; `spec.md` 5e899892bce6, `plan.md` 5e1481453895;
`specs/016-interaction-history/review/pr-feedback-1.md` and `pr-feedback-2.md`.
