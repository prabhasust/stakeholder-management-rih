# G5 pack — F-016 interaction history and the timeline building block — prepared by agent for human review

**Ready for review** (PR feedback 6). The four screen fixes are made, every F-016 screen is pictured and compared with
the design, and the differences kept are listed in section 2. **No independent review has seen this round's changes.**
One task is open (T069). Test results are in section 7.

## 1. What you are approving

Branch `sdd/F-016`, base `chore/sdd-factory-setup`. No pull request was opened. **`git commit` was refused to this
agent**, so the one-task-per-commit rule is not met for this round: the work is in the coordinator's "wip snapshot"
commits after bf20aee (latest seen 41f8f86). This pack's last edits may still need committing.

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
| `contracts/timeline-building-block.md` (this round) | be03fd2a1346 |
| `contracts/interaction-screens-ui.md` (this round) | 6e1b70bee5a6 |
| `contracts/record-store-hidden-links.openapi.yaml` (new) | 61cd9190f740 |
| `checklists/open-items.md` | 899773499546 |
| `tasks.md` (ticks and added tasks since G4) | 064602a4f285 |

F-019 documents changed under CR-F016-10 (accepted, **DEC-F016-CR10**): `plan.md` 542be43014b6, `data-model.md`
b5e88db08db2, `contracts/assistant-bff.openapi.yaml` d47da87557ad, `contracts/assistant-seed.schema.json`
c9ee2032adb0, `contracts/assistant-copilot-studio.openapi.yaml` a12f3ba57af4; also `contracts/assistant-port.md`,
`connector-specification.md`, ADR-F019-04. Other features' contracts changed in earlier rounds (code owners): F-005,
F-006, F-009, F-014, F-048.

**`spec.md` was not edited and now differs from the screens** (your amendment): Story 1 sc. 1 and 8 and FR-005 say
"Summary tab"; sc. 4, FR-002 and NFR-002 say an entry "expands in place"; sc. 6 says "Log one". Each follows pr
feedback 6 and design-system 12.1.

## 2. Summary

The feature: an interaction history on person and organisation pages with filters; log, edit and confirm an
interaction; view its source; soft delete, archive and restore; types and topics as settings. 13 backend doors,
synthetic pack 2.12.0.

This round (screens only; no door, contract of a door or access rule changed):

- **The four fixes:** the history is on an "Interactions" tab; each entry shows a two-line summary; each node is the
  type's icon; "Log interaction" is offered once, in the record header. Browser check for each:
  `tests/e2e/timeline-design.spec.ts`.
- **Also built from 12.1 and 12.4:** the "Selected interaction" panel and tinted entry; the participants table (panel
  and interaction page); the interaction page's header card; titled form sections, topic chips, a fixed action bar.
- **"Last contact"** on a person's page now comes from the history the page reads, only over interactions the user may
  open, with no new store call. The earlier pack blamed F-014; the cause is F-050's card view
  (`register-views.ts:174`).
- **Shared code touched:** F-013's record tabs (a tab may stay drawn while hidden), its record header (type icon), two
  icons. This is why the full browser suite was run, though feedback 6 expected none.
- **Found by that suite and fixed (older than this round, please look):** the Interactions pages had switched on Home's
  "Log an interaction" tile and button. They opened a page that says "not ready yet" to most roles, and were offered to
  roles that may not log. They now open the form, only for a user who may create (F-051 FR-040). This changes F-051's
  Home, its answer-key generator and key; its `data-model.md` 2.3 still states the old rule (F-051 owner).

**Pictures:** `specs/016-interaction-history/evidence/`, 1440×900 and 390×844, light; person history and interaction
page also dark and contrast. Person and organisation history, empty, no match, error; interaction page, not found,
remove confirm; source panel, opened and unavailable; log form, its errors, its foot, refused; edit form with an
error; removed list and empty; `/interactions` as S&E Lead and as Engager; Home. They were taken from the system the browser
tests start, which uses the same definition as `npm run start:local`. Whole-page pictures use a window as tall as the
page.

**Differences from design-system 12.1 and 12.4 that are kept:**

| Difference | Reason |
|---|---|
| No duration on an entry | The record holds no duration |
| No linked-commitment or notes chips on an entry; no commitment card in the panel | Commitments are F-021 |
| No position card in the panel | F-019 and F-030 |
| No "Record stewardship" card or "Request correction" | The data-quality feature is not merged |
| No "Create briefing", role lens pills or relationship status pill | F-030, F-015, F-025 |
| Tabs read Summary, Interactions, Details, Roles seen | F-051's tabs; Commitments and Documents tabs come with their features |
| On "Interactions", the page's counts, Key facts and Owners are not shown | 12.1 gives the two columns to the history and the selected interaction; they are on the other tabs |
| Filters above the history | Required (FR-012); the concept shows none |
| Topics to add are buttons beside the chosen chips | A drop-down that adds on change adds topics as the arrow keys pass them |
| The fixed action bar holds Cancel and Save only | 12.3's other words and buttons belong to capture review (F-018) |
| `/interactions` is a card of restore links, or "not ready yet" | No list of interactions is required (DEC-F016-12) |

## 3. Trace coverage

`check_traceability.py --feature 016 --stage implement` passed (Observed): no requirement without a task or a test.
It shows that a test names each ID, not that the requirement is fully met; see section 4.

## 4. What is not met, and what needs your eye

Independent review passes 4 and 5 are done; pass 5 (`reviews/pr-review.md`) raised the screens and is answered here.

| # | Gap | Effect | Decision needed |
|---|---|---|---|
| 1 | CR-F016-09 is accepted with conditions (DEC-F016-CR09). Conditions 3 and 4 are open | **FR-021 (confirm), the date part of FR-019, and FR-029's parity are refused outside simulated mode** | Security lead, then a sandbox tester |
| 2 | Person page "Last contact": **fixed.** The stakeholder list's card still shows none (F-050's card door, not changed) | The card says less than the page | **Follow-up change request to F-050** |
| 3 | DEC-F016-CR10 condition 2: the margin is about two meetings; the pilot target is 38 against 32 now | The next pack growth needs a new limit | Product owner |
| 4 | DEC-F016-CR10 condition 1: whether the real assistant returns 167 citations is unknown | The mock is early warning only | Sandbox tester, cost owner |
| 5 | **Open before sandbox.** The connector accepts `null` only in secured columns; the real store probably sends it for any empty column | The search fault would return | **F-005 owner:** drop nulls in unsecured columns, with a test |
| 6 | **Open before sandbox.** `source-check.ts` reports a busy or unavailable store as `denied` | A false AI permission alert, likelier with 157 sources | **F-019 owner:** change request |
| 7 | `access-probe-records.test.ts` takes 381 s alone; limit 600 s (was 240 s). **Accepted** (feedback 6) | A slow access probe | Follow-up: split the file at the WVR-PERF-01 pass |
| 8 | 300 visible people take 41 store calls for the first page, budget 14 (T069); page times last measured at T036 | Slow for very large organisations | End-to-end speed pass (WVR-PERF-01) |
| 9 | Screen differences from the design | See the table in section 2 | Confirm |
| 10 | Calendar-event sources cannot be opened (DEC-F016-09 and CR-F016-06 open) | The screen says so | Product owner (release) |
| 11 | The document store gives one reply for a removed and a hidden file | An owner who lost access is told "The original is no longer available." | Accepted as built |
| 12 | The change history does not say which topic was added or removed | FR-017 may need it | Product owner |
| 13 | A draft with no people is on no timeline (OI-F016-20) | Its owner cannot find it again | Product owner |
| 14 | F-006 changes: one log entry for a request, a record query by id only, keyword search skips hidden fields (OI-F016-22) | Another feature's code | F-006 owner |
| 15 | DEC-F016-CR10 condition 3: answer time and source reads (up to about 3.3 times the old maximum) are not measured | Ask may be slower | End-to-end speed pass (WVR-PERF-01) |
| 16 | The removal confirm step reads "a S&E lead" (UI-04's words) | A grammar slip | Product owner |

## 5. Assumptions, decisions and open questions

Accepted as built in feedback 6: Q1 to Q6 (Q6: FS 2.2 "Owned stakeholders" read as written), DEC-F016-07, -09, -12,
and the build defaults of review pass 5's table. Accepted in feedback 5: the header card counts as "key details"
(FR-005); test limits of 30 s.

| Assumption or decision made this round | Owner |
|---|---|
| "Last contact" is left blank, not "None yet", when no entry on the first page is confirmed and more pages exist | product owner |
| The history is drawn while another tab is chosen, so it is read once when the page opens | tech lead |
| The empty history's one action (FS 9.5) is the header's button | product owner |

Also open: OI-F016-01, -02, -08; OI-F017-03; sandbox runs; reading level check RC-F016-RL; installing
`pipeline/proposed/ci-f016-additions.yml`.

## 6. Changes since last approval

The documents in section 1. `check_gate.py --gate G4` (Observed) reports G3 stale for the plan, data model, research,
threat model and four contracts, and G4 stale for `tasks.md`.

**How to read this change:** `specs/016-interaction-history/implementation-notes.md`, "PR feedback 6".

## 7. Agent self-check

Observed on 8 Dec, simulated mode. Mock results are early warning, never proof.

| Check | Result |
|---|---|
| build, lint (token-use 0 findings), type check | passed |
| residency (12 processing locations unrecorded), Graph scopes, traceability | passed |
| `generate`, `validate`, `reconcile` | passed |
| browser: F-016's specs, register accessibility, smoke set | 111 passed, 17 skipped (15 are the picture runs) |
| browser, after the Home fix: Home, shell, sign-in, route guard, F-016's design checks | 58 passed |
| pictures (`npm run test:e2e:shots-timeline`) | 16 of 16 |
| `vitest run --changed chore/sdd-factory-setup`, 3 workers | 571 files, 5350 passed, 17 skipped, 4 todo |
| full `npm run test:e2e` (once, before the Home fix) | 1210 passed, 7 failed, 329 skipped. 5 were the Home fault (fixed, pass); 2 date failures passed alone (the run crossed midnight UTC) |
| full `npm test`, 3 workers, after the last code change | 898 files, 8205 passed, 19 skipped, 4 todo; no failure and no load timeout |
| performance | not run (WVR-PERF-01) |
| secret scan | **Observed by the coordinator**, not by this agent: gitleaks 8.30.1 with `.gitleaks.toml`, 91 commits, no leaks, at bf20aee, 10:20 local. **This round's later changes are not scanned** |

No human-owned file was edited by this agent. No injection suspect.

## 8. Recommendation (the agent's, not a decision)

Before approving: (1) commit this pack, then run gitleaks over the commits after bf20aee; (2) look at the pictures and the differences
table; (3) have this round reviewed. Then approve if those hold, and amend `spec.md` as in section 1.

## Sources used

As `specs/016-interaction-history/plan.md` "Sources used"; `spec.md` 5e899892bce6, `plan.md` 5e1481453895;
`specs/016-interaction-history/review/pr-feedback-6.md` 34eaff4ab184; `design/design-system.md` sections 12.1, 12.3,
12.4; `governance/decisions/DECISIONS.md` DEC-F016-CR10.
