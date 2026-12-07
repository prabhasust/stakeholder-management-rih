# G5 pack — F-016 interaction history and the timeline building block — prepared by agent for human review

**Ready for review** after PR feedback 1. One task is open (T069: the store-call figure for very large organisations),
and CR-F016-09 needs the architect's and security lead's decision (section 4). The full test run is not green: one
intermittent failure is unexplained (section 7).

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
| `contracts/timeline-building-block.md` | fc5f070f6d75 |
| `contracts/record-store-hidden-links.openapi.yaml` (new) | f9dec188da3a |
| `checklists/open-items.md` | 46e928be3485 |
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
- How to read the code: the "How to read this change" sections of `specs/016-interaction-history/implementation-notes.md`.

## 3. Trace coverage

`check_traceability.py --feature 016 --stage implement` passed (Observed): no requirement without a task or a test.
It shows that a test names each ID, not that the requirement is fully met; see section 4.

## 4. Review results and what is not met

No independent E-review has been run on this change; the builder does not arrange its own review.

| # | Gap | Effect | Decision needed |
|---|---|---|---|
| 1 | CR-F016-09 (ADR-F016-09): the record store gains a yes or no question, "are there links you may not read?" | Built against the mock only. In a real store, a confirm or date change is refused as unavailable until it exists (OI-F016-21) | Approve or reject |
| 2 | CR-F016-08 was accepted at the PR gate; its reply also carries `hiddenFields`, which the proposal did not name | The form hides boxes the user may not write | Confirm |
| 3 | An organisation with 300 visible people takes 41 store calls for its first page, budget 14 (NFR-PERF-10; T069, Observed 8 Dec). Its filter choices fell from 75 calls to 29 | Slow for very large organisations | Left to the end-to-end speed pass (WVR-PERF-01, record pending) |
| 4 | Calendar-event sources cannot be opened (DEC-F016-09 and CR-F016-06 open) | The screen says the original can't be opened | Product owner (left to release) |
| 5 | `gitleaks` not run: the project has no npm script for it | Secret scan is the foundation test only | Run it before merge |
| 6 | Speed was last measured at T036, before the later changes | Page times are not proven | The same end-to-end speed pass |
| 7 | The document store gives one reply for a removed and a hidden file | The owner who has lost access is told "The original is no longer available." | Confirm |
| 8 | The change history does not say which topic was added or removed | FR-017 may need it | Product owner |
| 9 | A draft with no people is on no timeline (OI-F016-20) | Its owner cannot find it again from the screens | Product owner |
| 10 | F-006 changes: one log entry for a request (table `several_tables`), a record query by id only, keyword search skips hidden fields. Not checked: whether the record search door has the same hidden-summary gap | Another feature's code | F-006 owner |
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
research, threat model and three contracts (interaction answer key, interaction BFF, timeline building block), which the
approved tasks and the G4 notes told the implementer to update, and G4 stale for `tasks.md`.

## 7. Agent self-check

Observed on 8 Dec after PR feedback 1, simulated mode. Mock results are early warning, never proof.

| Check | Result |
|---|---|
| build, lint, type check, `validate`, `reconcile` | passed |
| `npm test` | **not green**: 756 of 757 files, 6874 tests passed, 1 failed, 19 skipped, 4 todo (see below) |
| offline suite, run by itself | 146 of 146 files, 1336 tests passed, 2 todo |
| browser tests, all features | 367 passed, 3 skipped |
| performance | not run (gap 6) |
| residency, Graph scopes, traceability | passed |
| secret scan | foundation scan passed in `npm test`; `gitleaks` not run |

The 1 failure is intermittent and **not explained**. Inside `records-offline`, F-014's `register-list-search` case
"fr_001 every card is valid" was listed a card whose id is not in the seed. It has now failed this way in two full runs.
The same file passed in the same full run outside the offline wrapper, alone, and in the offline suite run by itself.
The case now prints the card when it happens, so the next occurrence can be explained. It lists stakeholders, so a person
should not dismiss it as noise until the card has been seen.

No human-owned file was edited. No injection suspect.

**Before committing:** make sure the deletion of `test-results/debug-t016.txt` is committed. It reached the base with
F-014's merge, it has twice come back after being deleted, and the snapshot commits still hold it (Inferred: the snapshot
job restores that folder). Any other change under `test-results/` is run output and should not be merged. The last browser
run left three such changes, which the agent was not permitted to restore:
`git restore test-results/contrast-report-e2e-profile.json test-results/register-duplicate-timing.json test-results/register-performance.json`
(check the snapshot commits too).

## 8. Recommendation (the agent's, not a decision)

Approve with conditions: decide gaps 1 and 2, restore the three `test-results/` files, run `gitleaks`, and run the whole
suite and the browser tests again after the rebase on F-051. T069 stays open until the end-to-end speed pass or an
approved change to the figure.

## Sources used

As `specs/016-interaction-history/plan.md` "Sources used"; `spec.md` 5e899892bce6, `plan.md` 5e1481453895;
`specs/016-interaction-history/review/pr-feedback-1.md`.
