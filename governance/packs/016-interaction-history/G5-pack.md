# G5 pack — F-016 interaction history and the timeline building block — prepared by agent for human review

**Ready for review**, with 4 tests red (two known causes) and one requirement only partly met on screen (section 4).

## 1. What you are approving

The change on branch `sdd/F-016` against `560edd6` (354 files; much of it is generated synthetic data). Not committed by the
agent beyond the driver's snapshots, no pull request opened (`prompts/implement-guardrails.md`).

Documents changed after their approval, to re-approve (SHA-256, first 12):

| File | Hash |
|---|---|
| `specs/016-interaction-history/data-model.md` | bcb85a320c3d |
| `specs/016-interaction-history/research.md` | 7da415f23be5 |
| `specs/016-interaction-history/threat-model.md` | 43040751c157 |
| `specs/016-interaction-history/test-strategy.md` | 745157209da8 |
| `specs/016-interaction-history/contracts/interaction-bff.openapi.yaml` | b06699a75d03 |
| `specs/016-interaction-history/contracts/interaction-answer-key.schema.json` | b136650b25d9 |
| `specs/016-interaction-history/checklists/open-items.md` | a642463ebee2 |
| `specs/016-interaction-history/tasks.md` (ticks only) | 73e7b3ac1c2e |

Contracts and tests of other features were also changed; each is listed in `implementation-notes.md`.

## 2. Summary

- A timeline on person and organisation pages, with filters, that later features can add entry kinds to.
- Log, edit and confirm an interaction; view its source; soft delete, archive and restore; types and topics as settings.
- 12 backend doors, access rules for drafts and removal, and synthetic pack 2.8.0.
- All 40 tasks are ticked.
- How to read the code: `specs/016-interaction-history/implementation-notes.md`, "How to read this change".

## 3. Trace coverage

`check_traceability.py --feature 016 --stage implement` passed (Observed): no requirement without a task or a test.
Traceability shows that a test names each ID, not that the requirement is fully met; see section 4.

## 4. Review results and what is not met

No independent E-review has been run on this change; the builder does not arrange its own review.

| # | Gap | Effect | Decision needed |
|---|---|---|---|
| 1 | A type the hub administrator adds cannot be picked on the form (FR-026, Story 9 scenario 1) | The backend accepts it; the screen offers only the six default types | A change request for a door or field that lists types, or accept until F-034 |
| 2 | `getInteraction` makes 8 store calls, budget 7, when the owner is not one of the people (NFR-PERF-10) | 2 tests red | Approve a CON-08 change request, or change the figure |
| 3 | F-009 test `f009-on-demand` expects 7 Dec 2026 09:00 to be in the future | 2 tests red (it and `records-offline`, which re-runs it). Not caused by F-016; Inferred to fail on every branch | F-009 owner fixes the fixed date |
| 4 | Calendar-event sources cannot be opened (DEC-F016-09 Open) | The screen says the original can't be opened | Product owner |
| 5 | `gitleaks` not run (not installed) | Secret scan is the foundation test only | Run it before merge |
| 6 | No screenshot review against the owner's screen patterns was done | Look and layout are unreviewed | Check the timeline and interaction page at 1440×900 and 390×844 |

## 5. Assumptions and open questions

Every assumption is under "Decisions taken by default" in `implementation-notes.md`. Ones to look at first:

| Assumption | Owner |
|---|---|
| A restore is accepted without `If-Match`, although the contract lists it | tech lead |
| `EntryPerson.roles` may be empty (was at least 1) | tech lead |
| A type code once listed can only be retired, never removed | product owner |
| Keyword search also covers notes the user may see; the plan says subject and summary | security and privacy |
| CON-08 version stays 1.3.0 | tech lead |
| RS-20 (drafts hidden) is kept in the records mock | F-005 owner |

Also open: GEN-014 and GEN-009-R4 synthetic-data reviews (two seeds are held at 2.7.0 until then); OI-F016-01, -02, -08;
OI-F017-03; sandbox runs; reading level check RC-F016-RL (yours to mark); installing `pipeline/proposed/ci-f016-additions.yml`.

## 6. Changes since last approval

The documents in section 1. `check_gate.py --gate G4` reports G3 stale for the data model, research, threat model, answer-key
schema and BFF contract, which the approved tasks told the implementer to update.

## 7. Agent self-check

Observed in the closing run, simulated mode. Mock results are early warning, never proof.

| Check | Result |
|---|---|
| build, lint, type check | passed |
| `npm test` | 6,536 passed, 11 failed. Run again: 4 still fail (gaps 2 and 3); the rest pass (port in use, load, and one buffer limit fixed in `access-offline`) |
| browser tests | 367 passed, 3 skipped |
| performance | passed: person page p95 1.3 s, organisation 1.8 s, keyword filter 0.3 s |
| residency, Graph scopes, traceability | passed |
| secret scan | foundation scan passed in `npm test`; `gitleaks` not run |

Not covered: after a removal, search, last contact and "Roles seen" are not each checked; a confirm retried after the owner
loses the right; the performance run measures one person and one organisation, not every one in the answer key.

No human-owned file was edited. No stop event in the closing run. No injection suspect.

**Before committing:** the browser run overwrote one tracked file under `test-results/` and deleted three. They are run
output, not part of this feature. The agent's restore command was not permitted; run
`git restore --source=560edd6 -- test-results`.

## 8. Recommendation (the agent's, not a decision)

Approve with conditions: decide gaps 1 and 2, have gap 3 fixed, and run `gitleaks` before merge. If a new type must be
pickable at this release, reject and raise the change request for gap 1.

## Sources used

As `specs/016-interaction-history/plan.md` "Sources used"; `spec.md` 5e899892bce6, `plan.md` 0981013fa7a1.
