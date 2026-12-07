# G5 pack — F-016 interaction history and the timeline building block — prepared by agent for human review

**Ready for review**, with two tasks open (T045 partly met, T057 not built) and one store-call budget missed for very
large organisations (section 4).

## 1. What you are approving

The change on branch `sdd/F-016` against `560edd6` (about 390 files; much of it is generated synthetic data). The
branch holds only the driver's snapshot commits. No pull request was opened (`prompts/implement-guardrails.md`).

Documents changed after their approval, to re-approve (SHA-256, first 12):

| File under `specs/016-interaction-history/` | Hash |
|---|---|
| `plan.md` | 5e1481453895 |
| `data-model.md` | bcb85a320c3d |
| `research.md` | 7da415f23be5 |
| `threat-model.md` | 43040751c157 |
| `test-strategy.md` | 745157209da8 |
| `nfr-verification-plan.md` | 730efd4b9b1e |
| `contracts/interaction-bff.openapi.yaml` | 7c804274ad34 |
| `contracts/interaction-answer-key.schema.json` | c8a2174bfa99 |
| `checklists/open-items.md` | a642463ebee2 |
| `tasks.md` (ticks only since G4) | 387be0410b15 |

Other features' contracts changed (code owners): F-005 `record-store-webapi.openapi.yaml` (now 1.4.0) and
`records-seed.schema.json`; F-006 `access-answer-key.schema.json`; F-009 `access-change-answer-key.schema.json`;
F-014 `register-bff.openapi.yaml`; F-048 `local-pack.schema.json`. Other features' tests that changed are listed in
`implementation-notes.md`.

## 2. Summary

- A timeline on person and organisation pages, with filters, that later features can add entry kinds to.
- Log, edit and confirm an interaction; view its source; soft delete, archive and restore; types and topics as settings.
- 13 backend doors, access rules for drafts and removal, and synthetic pack 2.8.0.
- 59 of 61 tasks are ticked (T045 and T057 are open).
- How to read the code: the "How to read this change" sections of `specs/016-interaction-history/implementation-notes.md`.

## 3. Trace coverage

`check_traceability.py --feature 016 --stage implement` passed (Observed): no requirement without a task or a test.
It shows that a test names each ID, not that the requirement is fully met; see section 4.

## 4. Review results and what is not met

No independent E-review has been run on this change; the builder does not arrange its own review.

| # | Gap | Effect | Decision needed |
|---|---|---|---|
| 1 | T045: a link the editor cannot read is not counted by the confirm rule and its date is not moved | A change can be refused although the rule is met. That link keeps the old date. Inferred, not tested: a draft link with no role that the owner can no longer read would not stop a confirm | Accept for now, or approve a record-store rule or a service identity |
| 2 | T057: the new-interaction form offers every team and sensitivity level (FR-013) | Saving with one the user does not hold is refused | Approve or reject `CR-F016-08` (one added reply field) |
| 3 | An organisation with 300 visible people took 41 store calls for its first page, budget 14 (NFR-PERF-10) | Slow for very large organisations | Raise the budget, lengthen F-005's next-page address limit, or take the proposal in the notes |
| 4 | Calendar-event sources cannot be opened (DEC-F016-09 and CR-F016-06 open) | The screen says the original can't be opened | Product owner |
| 5 | `gitleaks` was not run (not installed, as recorded by earlier runs) | Secret scan is the foundation test only | Run it before merge |
| 6 | Speed was last measured at T036, before the convergence changes | Page times after those changes are not proven | Covered by the end-to-end speed pass before F-036 (WVR-PERF-01, owner rule of 7 Dec) |
| 7 | Screens do not yet follow the owner's timeline pattern | As ruled at G4 Q6: F-051 task T028 restyles after F-016 is on the base | None now |

## 5. Assumptions and open questions

Every assumption is under the "Decisions taken by default" headings in `implementation-notes.md`. Look at these first:

| Assumption | Owner |
|---|---|
| A restore is accepted without `If-Match`, although the contract lists it | tech lead |
| A type code once listed can only be retired, never removed | product owner |
| 20 people are read per query, where CR-F016-03 part D says 100 (see gap 3) | tech lead |
| The interaction page uses F-013's record header, not the whole record page | UI owner |
| A bad value of a known timeline filter is named as `filters.<name>` | tech lead |
| RS-20 (another user's draft is hidden) is kept in the records mock | F-005 owner |

Also open: at the rebase F-016 takes the next free pack version and the synthetic-data reviews are drafted then;
OI-F016-01, -02, -08; OI-F017-03; sandbox runs; reading level check RC-F016-RL (yours to mark); installing
`pipeline/proposed/ci-f016-additions.yml`.

## 6. Changes since last approval

The documents in section 1. `check_gate.py --gate G4` reports G3 stale for the plan, data model, research, threat model
and the two contracts, which the approved tasks and the G4 notes told the implementer to update.

## 7. Agent self-check

Observed in the continuation run of 7 Dec (after 22:00), simulated mode. Mock results are early warning, never proof.

| Check | Result |
|---|---|
| build, lint, type check | passed |
| `npm test` | 745 of 748 files passed. The 3 others: see below |
| browser tests | not run in this run. Last run, after T056: 370 passed, 3 skipped. No screen code changed since |
| performance | not run (gap 6) |
| residency, Graph scopes, traceability | passed |
| secret scan | foundation scan passed in `npm test`; `gitleaks` not run |

The 3 files of the full run: `start-command` could not listen on port 3000 (Observed: address in use);
`tls-web-dev-server` did not pass (Inferred: the same held ports, as in earlier runs); `records-offline` passed alone
(3 of 3) in 581 s of its 600 s limit, so it times out inside a full run.

No human-owned file was edited. No injection suspect.

**Before committing:** make sure the deletion of `test-results/debug-t016.txt` is committed. It reached the base with
F-014's merge, it has twice come back after being deleted, and the snapshot commits still hold it (Inferred: the snapshot
job restores that folder). Any other change under `test-results/` is run output and should not be merged.

## 8. Recommendation (the agent's, not a decision)

Approve with conditions: record a decision on gaps 1 to 3, run `gitleaks`, and run the browser tests and the two
port-bound tests on a free machine before merge.

## Sources used

As `specs/016-interaction-history/plan.md` "Sources used"; `spec.md` 5e899892bce6, `plan.md` 5e1481453895.
