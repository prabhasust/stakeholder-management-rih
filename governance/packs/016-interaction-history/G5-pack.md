# G5 pack — F-016 interaction history and the timeline building block — prepared by agent for human review

**Needs input** (PR feedback 3). F-016 is merged onto F-051 at pack 2.12.0, staged and not committed. It cannot be
proven or merged until the owner records two synthetic-data reviews, **GEN-018** and **GEN-009-R8**. Until then no test
that starts the system, and no browser test, can run, so the merged backend routes and screens are **not verified**.
One task is open (T069: the store-call figure for very large organisations).

## 1. What you are approving

The merge in progress on branch `sdd/F-016` (`git merge --no-ff --no-commit sdd/F-051`), for the coordinator to commit.
No pull request was opened.

Identity seeds to review (Observed). Each differs from F-051's only in `packVersion` and its record id:

| File | Record | SHA-256 |
|---|---|---|
| `data/synthetic/seeds/sys-001.json` | GEN-018 | `99e62ff10aeea6b36517c98230f19574390d350fe06f5b3a1e13a1c106295594` |
| `data/synthetic/seeds/sys-001-changes.json` | GEN-009-R8 | `2f7aef4590f34e191579ae8d089a8cc1c4af7c93d99c110a5647c523e7446131` |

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
| `contracts/record-store-hidden-links.openapi.yaml` (new) | 61cd9190f740 |
| `checklists/open-items.md` | 899773499546 |
| `tasks.md` (ticks and added tasks since G4) | 064602a4f285 |

Other features' contracts changed (code owners): F-005 `record-store-webapi.openapi.yaml` and
`records-seed.schema.json`; F-006 and F-009 answer-key schemas and F-009 `directory-change-records.schema.json`
(pack 2.12.0); F-014 `register-bff.openapi.yaml`; F-048 `local-pack.schema.json`.

## 2. Summary

- A history card on person and organisation pages, with filters, that later features can add entry kinds to.
- Log, edit and confirm an interaction; view its source; soft delete, archive and restore; types and topics as settings.
- 13 backend doors, access rules for drafts and removal, synthetic pack 2.12.0.
- 71 of 72 tasks are ticked (T069 is open).
- This round: the rebase; F-016's screens on F-051's shared parts; "Log interaction" in the person header; every
  hidden-link question written to the access log; two keyboard and wording fixes from review pass 3.
- The merge exposed five faults, now fixed (`implementation-notes.md`, "PR feedback 3"). One needs an owner's eye: the
  assistant's six-week question is now asked without F-016's meetings and people, to stay inside the 50 sources its
  contract allows, so its recorded answer is not complete against the hub's records.

## 3. Trace coverage

`check_traceability.py --feature 016 --stage implement` passed (Observed): no requirement without a task or a test.
It shows that a test names each ID, not that the requirement is fully met; see section 4.

## 4. Review results and what is not met

Independent review pass 3 is in `specs/016-interaction-history/reviews/pr-review.md`. The merge and the changes of this
round have **not** been reviewed independently.

| # | Gap | Effect | Decision needed |
|---|---|---|---|
| 1 | CR-F016-09 (ADR-F016-09) is **accepted with conditions** (DEC-F016-CR09). Conditions 1, 2 and 5 are met in simulated mode. Conditions 3 (security lead reviews the Dataverse rule before it is built) and 4 (a person tests it in sandbox before live use) are open | **FR-021 (confirm), the date part of FR-019, and FR-029's parity are refused outside simulated mode** until conditions 3 and 4 are met | Security lead, then a sandbox tester |
| 2 | An organisation with 300 visible people takes 41 store calls for its first page, budget 14 (NFR-PERF-10; T069) | Slow for very large organisations | End-to-end speed pass (WVR-PERF-01) |
| 3 | FR-005 under 768 px: the history sits below the header card, and **above** the side "Key facts" card | F-051's layout; the header card is read as "key details" (ASSUMPTION) | Product owner |
| 4 | Not built from design-system 12.1: "Selected interaction" panel, duration, entry footer chips and "Open source" button, selected tint, "Record stewardship" card | The history looks simpler than the concept | Product owner |
| 5 | Calendar-event sources cannot be opened (DEC-F016-09 and CR-F016-06 open) | The screen says the original can't be opened | Product owner (release) |
| 6 | gitleaks not run: the project has no npm script for it | Secret scan is the foundation test only | Run before merge |
| 7 | Speed was last measured at T036 | Page times are not proven | The same speed pass |
| 8 | The document store gives one reply for a removed and a hidden file | An owner who lost access is told "The original is no longer available." | Confirm |
| 9 | The change history does not say which topic was added or removed | FR-017 may need it | Product owner |
| 10 | A draft with no people is on no timeline (OI-F016-20) | Its owner cannot find it again from the screens | Product owner |
| 11 | F-006 changes: one log entry for a request, a record query by id only, keyword search skips hidden fields (OI-F016-22) | Another feature's code | F-006 owner |

## 5. Assumptions, decisions and open questions

| Assumption or decision | Owner |
|---|---|
| **Test time limits raised from 5 s to 30 s** (`records-offline.test.ts` and the fault-mode cases of `record-store-interactions.test.ts`). They only stop hung runs; no assertion changed. Yours to agree | you, at G5 |
| The proving list page now loads on demand, to keep the first load inside F-010's budget (170,773 of 173,532 bytes) | F-010 and F-013 owners |
| F-016's pack rows are numbered from 7001 (F-050 uses 5001) | tech lead |
| Overdue commitments in the answer key go by due date, not the status word | tech lead |
| A restore is accepted without `If-Match` | tech lead |
| A new interaction's ids come from the caller and the `Idempotency-Key` | tech lead |
| A type code once listed can only be retired, never removed | product owner |
| 20 people are read per query, where CR-F016-03 part D says 100 | tech lead |
| A bad value of a known timeline filter is named as `filters.<name>` | tech lead |
| RS-20 (another user's draft is hidden) is kept in the records mock | F-005 owner |

Also open: OI-F016-01, -02, -08; OI-F017-03; sandbox runs; reading level check RC-F016-RL; installing
`pipeline/proposed/ci-f016-additions.yml`.

## 6. Changes since last approval

The documents in section 1. `check_gate.py --gate G4` (Observed) reports G3 stale for the plan, data model, research,
threat model and four contracts, and G4 stale for `tasks.md`.

## 7. Agent self-check

Observed on 8 Dec, simulated mode. Mock results are early warning, never proof.

| Check | Result |
|---|---|
| build, lint (token-use 0 findings), type check, `tokens:contrast` | passed |
| `generate`, `validate`, `reconcile` | passed |
| residency, Graph scopes, traceability | passed |
| first-load budget | passed |
| `npm test`, once, 3 workers | **failed**: 757 files passed, 133 failed, 2 skipped (892) |
| browser tests (F-016's and the smoke set) | **not run**: the setup refuses the unreviewed identity seed |
| performance | not run |
| secret scan | gitleaks not run |

The 133 failing files:

- **132 expected:** the missing review record. They either say "The seed GEN-018 has no review record yet", cannot start
  the system because of it, or are wrapper tests that run such files (the offline runs and
  `earlier-features-on-pack-2-8`). That the wrappers hold no other failure is Inferred from their output.
- **1 under load (DEC-TEST-LOAD-01):** `tests/unit/shell/use-shell-session.test.tsx` passed when run alone.

Not run because of the block, so still to be proven: all system tests (the confirm and date-change refusals, source
reads over the one joined documents mock, the merged server routes) and every browser spec, including the two rewritten
timeline specs and the four new entries in F-051's screen list.

No human-owned file was edited. No injection suspect.

## 8. Recommendation (the agent's, not a decision)

Hold. In order: (1) commit the merge, deleting `apps/web/src/features/register/SummaryColumns.tsx` and
`data/synthetic/held-seeds.ts`, which are emptied; (2) write review records GEN-018 and GEN-009-R8; (3) run the tests
that were blocked and the browser tests; (4) look at the person, organisation and interaction screens; (5) run gitleaks;
then return to this gate.

## Sources used

As `specs/016-interaction-history/plan.md` "Sources used"; `spec.md` 5e899892bce6, `plan.md` 5e1481453895;
`specs/016-interaction-history/review/pr-feedback-3.md`; `design/design-system.md` section 12.1.
