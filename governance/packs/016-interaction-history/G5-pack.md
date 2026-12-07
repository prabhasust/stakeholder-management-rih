# G5 pack — F-016 interaction history and the timeline building block — prepared by agent for human review

**Ready for review** (PR feedback 4 and 5). Both blocking points are done, and the tests that were blocked have run.
Running them found faults the merge had left; they are fixed and listed in section 2. Two things are still not done:
**gitleaks did not run** (it needs an approval this run could not get), and **no independent review has seen the changes
since pass 3**. One task is open (T069).

## 1. What you are approving

Branch `sdd/F-016`, base `chore/sdd-factory-setup`. No pull request was opened. The driver's "wip snapshot" commits hold
most of this round; the last edits are in the working tree, uncommitted. Review records GEN-018 and GEN-009-R8 are in
place (b30bb4a).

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

| File under `specs/019-assistant-connector-and-ai/` (CR-F016-10) | Hash |
|---|---|
| `plan.md` | 542be43014b6 |
| `data-model.md` | b5e88db08db2 |
| `contracts/assistant-bff.openapi.yaml` | d47da87557ad |
| `contracts/assistant-seed.schema.json` | c9ee2032adb0 |
| `contracts/assistant-copilot-studio.openapi.yaml` | a12f3ba57af4 |

Also edited there: `contracts/assistant-port.md`, `connector-specification.md`, ADR-F019-04. Other features' contracts
changed in earlier rounds (code owners): F-005, F-006, F-009, F-014, F-048.

## 2. Summary

The feature: a history card on person and organisation pages with filters; log, edit and confirm an interaction; view
its source; soft delete, archive and restore; types and topics as settings. 13 backend doors, synthetic pack 2.12.0.

This round:

- **B1.** The hidden-links log entry uses `action=hidden_links`. The test checks the entry against F-006's schema; with
  `check=` put back it failed on the `detail` pattern (Observed).
- **B2.** The six-week answer holds **every** meeting again: 32 meetings, **157 sources**, the six pack meetings
  included. Ask's source limit is **167** (it was 50): 157 and a margin of 10. See
  `specs/016-interaction-history/architecture/CR-F016-10-ask-source-limit.md`.
- **Faults found by the blocked tests, fixed.** The one a person would have met: **searching interactions answered
  "The hub is not available" when a result had been logged by hand.** The fix is in the records mock, which sent an
  empty column as `null`. The others: a focus ring missing in "Date and time", an unthemed hidden heading, crowded
  buttons under the filters, and tests or keys left behind by the merge (`implementation-notes.md`).
- **Pictures** (1280 px, light): `specs/016-interaction-history/evidence/` — person, filtered, empty, organisation.

## 3. Trace coverage

`check_traceability.py --feature 016 --stage implement` passed (Observed): no requirement without a task or a test.
It shows that a test names each ID, not that the requirement is fully met; see section 4.

## 4. What is not met, and what needs your eye

Independent review pass 3 is in `specs/016-interaction-history/reviews/pr-review.md`.

| # | Gap | Effect | Decision needed |
|---|---|---|---|
| 1 | CR-F016-09 is accepted with conditions (DEC-F016-CR09). Conditions 3 and 4 are open | **FR-021 (confirm), the date part of FR-019, and FR-029's parity are refused outside simulated mode** | Security lead, then a sandbox tester |
| 2 | **A person's page says "Last contact: None yet"** beside confirmed meetings (see `evidence/timeline-person.png`). It reads F-014's preview card, which never works it out | The page contradicts itself; F-014 FR-001's meaning is not met on this page | Product owner: a change request to F-014 |
| 3 | CR-F016-10: the margin is about two meetings, and the pilot target is 38 meetings against 32 now | The next pack growth needs a new limit | Product owner |
| 4 | CR-F016-10: whether the real assistant can cite 157 sources, and what that costs, is unknown | The mock is early warning only | Sandbox tester, cost owner |
| 5 | The real store may send `null` for an empty column on any read, which the row schemas refuse (ASSUMPTION about the store) | The search fault could return in sandbox | F-005 owner |
| 6 | **gitleaks not run** | Secret scan is the foundation test only | Run before merge: `gitleaks git . --config .gitleaks.toml --log-opts="chore/sdd-factory-setup..HEAD" --redact` |
| 7 | `access-probe-records.test.ts` takes 381 s alone; its limit is now 600 s (was 240 s) | A slow access probe | Accept, or ask for the probe to be sped up |
| 8 | 300 visible people take 41 store calls for the first page, budget 14 (T069); page times last measured at T036 | Slow for very large organisations | End-to-end speed pass (WVR-PERF-01) |
| 9 | Not built from design-system 12.1: "Selected interaction" panel, duration, entry footer chips and "Open source", selected tint, "Record stewardship" card | The history is simpler than the concept | Accepted as a later feature (feedback 5) |
| 10 | Calendar-event sources cannot be opened (DEC-F016-09 and CR-F016-06 open) | The screen says so | Product owner (release) |
| 11 | The document store gives one reply for a removed and a hidden file | An owner who lost access is told "The original is no longer available." | Confirm |
| 12 | The change history does not say which topic was added or removed | FR-017 may need it | Product owner |
| 13 | A draft with no people is on no timeline (OI-F016-20) | Its owner cannot find it again | Product owner |
| 14 | F-006 changes: one log entry for a request, a record query by id only, keyword search skips hidden fields (OI-F016-22) | Another feature's code | F-006 owner |

## 5. Assumptions, decisions and open questions

| Assumption or decision | Owner |
|---|---|
| The plan lists no timeline pictures and P21 is not written down in the repository, so the agent chose the four states | you, at G5 |
| No saved list of the 132 blocked files was found, so the changed-file run (556 files) stood in for it | you, at G5 |
| The proving list page loads on demand, to stay inside F-010's first-load budget | F-010 and F-013 owners |
| F-016's pack rows are numbered from 7001 | tech lead |
| Overdue commitments in the answer key go by due date | tech lead |
| A restore is accepted without `If-Match` | tech lead |
| A new interaction's ids come from the caller and the `Idempotency-Key` | tech lead |
| A type code once listed can only be retired | product owner |
| 20 people are read per query, where CR-F016-03 part D says 100 | tech lead |
| A bad value of a known timeline filter is named as `filters.<name>` | tech lead |
| RS-20 (another user's draft is hidden) is kept in the records mock | F-005 owner |

Accepted in feedback 5: the header card counts as "key details" (FR-005); test limits of 30 s.

Also open: OI-F016-01, -02, -08; OI-F017-03; sandbox runs; reading level check RC-F016-RL; installing
`pipeline/proposed/ci-f016-additions.yml`.

## 6. Changes since last approval

The documents in section 1. `check_gate.py --gate G4` (Observed) reports G3 stale for the plan, data model, research,
threat model and four contracts, and G4 stale for `tasks.md`.

## 7. Agent self-check

Observed on 8 Dec, simulated mode. Mock results are early warning, never proof.

| Check | Result |
|---|---|
| build, lint (token-use 0 findings), type check | passed |
| `generate`, `validate`, `reconcile` | passed |
| residency (12 processing locations unrecorded, as before), Graph scopes, traceability | passed |
| `vitest run --changed chore/sdd-factory-setup`, 3 workers | 552 of 556 files passed; the 4 were real faults, fixed and passing |
| areas touched by the fixes, run again | 203 of 204 files; the 1 passed alone |
| web, timeline and design files after the style fixes | 83 files, 818 tests passed |
| browser: F-016's specs, smoke set, Ask pane core, screen-list checks | 670 passed, 17 failed, 6 skipped; 16 were real, fixed and passing; 1 passed alone |
| `npm run start:local` | every part ready |
| full `npm test` | not run again (feedback 5) |
| full `npm run test:e2e` | not run |
| performance | not run (WVR-PERF-01) |
| secret scan | **gitleaks not run** |

Passed alone after failing under load (DEC-TEST-LOAD-01): `tests/security/interaction-every-surface.test.ts`;
`tests/e2e/register-list-and-pages.spec.ts` (filters by organisation, owner and status).

No human-owned file was edited. No injection suspect.

## 8. Recommendation (the agent's, not a decision)

Before approving: (1) run gitleaks; (2) have the changes since review pass 3 reviewed, CR-F016-10 and the search fix
first; (3) look at the four pictures and decide gap 2. Then approve if those hold.

## Sources used

As `specs/016-interaction-history/plan.md` "Sources used"; `spec.md` 5e899892bce6, `plan.md` 5e1481453895;
`specs/016-interaction-history/review/pr-feedback-5.md` f0533407207f; `design/design-system.md` section 12.1.
