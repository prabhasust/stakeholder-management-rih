# G5 pack — F-023 risk and escalation register — prepared by agent for human review

**Needs input.** 96 of 98 tasks are ticked. The feature is built, merged with F-016 and tested, but it **cannot start on
its own pack (2.13.0) until a person writes two data review records**. T018 and T091 stay open for that reason.

Before you decide, in this order:

1. **Commit the merge** (`git commit --no-edit`). The agent was refused. The merge of `b97e7df` is staged.
2. **Write the two review records** (section 1.1), then run `npm test` on 2.13.0.
3. **Run the secret scan** over everything after `87653c5`.

## 1. What you are approving

The files of `sdd/F-023` with the merge committed. Paths are under `specs/023-risk-and-escalation-register/` unless they
start with another folder.

| File | SHA-256 (first 12) |
|---|---|
| `spec.md` (not changed) | `48f3da5ac64c` |
| `plan.md` | `41caed86347a` |
| `tasks.md` | `243b4d78d117` |
| `implementation-notes.md` | `a1e7e1598443` |
| `traceability.md` | `3133a78628ef` |
| `quickstart.md` | `6ff02df58807` |
| `contracts/risk-bff.openapi.yaml` | `e24640e6265a` |
| `contracts/risk-screens-ui.md` | `6e32b48f0cdb` |
| `contracts/risk-answer-key.schema.json` | `d60c96f7f20c` |
| `sandbox-handoff.md` | `241dfbc90e81` |
| `evidence/defects.md` | `414a8c1d8b96` |
| `docs/runbook-f023.md` | `0ed656a6c8c8` |
| `docs/release-notes/F-023.md` | `edff569b5f76` |
| `data/synthetic/answer-key/risk-answer-key.json` | `6da52211293e` |

### 1.1 Review records needed

| Record to write | Seed | seedSha256 |
|---|---|---|
| `governance/approvals/004-sign-in-with-entra/directory-review-GEN-019.yaml` | `data/synthetic/seeds/sys-001.json` | `b9abd79abd6c5362a95d5f55ee94fb05d1379377d140dc11754dfb3282b4b495` |
| `governance/approvals/009-joiners-movers-and-leavers/change-records-review-GEN-009-R9.yaml` | `data/synthetic/seeds/sys-001-changes.json` | `7bf91592b4feb7e52e35b9c37a9cef44a55b4daa23810b6ff54c1b0caec7e862` |

Both seeds differ from the approved GEN-018 and GEN-009-R8 only in the pack version and record ids (**Observed**).

## 2. Summary

1. A risk register with table and matrix views, a risk page, create and edit, owner change, close and archive.
2. Escalation to ELT or Board and clearing it, with history and one event per escalation; people, issue and interaction
   links.
3. Home's "Open risks" card (FR-031, T101).
4. One new right (the S&E lead may escalate; a risk's owner may too) and three new record tables, in the mock only.
5. The pack is 2.13.0 with 59 risks, 3 escalated. Everything ran in simulated mode, with synthetic data.

**This round:** merged F-016 (both features kept in every shared file); fixed what the merge broke; retook the screens
and fixed two wrapping labels; gave the Home card its own "may not show every risk" words (M-28).

## 3. Test-first gap (Constitution P10) — your decision

For these tests no failing run was seen before the code they test.

| Task | Test | Later proof run: code undone |
|---|---|---|
| T030 | `tests/system/risk-read.test.ts` | every case failed (in two steps) |
| T067 | `tests/system/risk-owner-change.test.ts` | every case failed |
| T068 | `tests/system/risk-lifecycle.test.ts` | all failed except one that tests an absence |
| T072 | `tests/e2e/risk-page.spec.ts` | 3 of 4 failed |
| T077 | `tests/e2e/risk-links.spec.ts` | 6 of 6 failed |

The proof runs show each test can fail, not that it was written first. The tests of T093, T094 and T097 also check
behaviour already built; each failed against a planted fault.

## 4. Trace coverage

- Every requirement has a task and every task a trace id. T101 is listed.
- `check_traceability.py --stage implement` **fails**: no test cites FS-NOT-04, FS-POS-02, FS-R2-02, FS-RPT-01 or
  FS-SOC-03. They are carried to other features. No empty citation was added.

## 5. Check results (Observed, 8 Dec, simulated mode)

No independent E-review was run by the builder (A1 rule 11).

**Test pack.** Anything that starts the system ran on a temporary **2.12.0**, whose identity seeds are the ones a person
has reviewed. **No system or browser test has run on 2.13.0.**

| Check | Pack | Result |
|---|---|---|
| Full `npm test -- --maxWorkers=3`, including every access test | 2.12.0 | 934 files passed, **5 failed** (8,648 tests passed, 5 failed, 19 skipped, 4 todo) |
| ...four of those, real merge faults | 2.12.0 | Fixed; each passes alone |
| ...`interaction-form-recovery` | 2.12.0 | Load only; passes alone (DEC-TEST-LOAD-01) |
| Full `npm run test:e2e` | 2.12.0 | 1,370 passed, 387 skipped, **1 failed** |
| ...`register-tree` "the move dialog lists only organisations the user may open" | 2.12.0 | Passes alone, 4 of 4 (DEC-TEST-LOAD-01) |
| Risk specs and pictures after the last screen change | 2.12.0 | 94 passed; 47 passed |
| `tests/unit`, `tests/contract`, pack, answer-key and size tests | 2.13.0 | 450 files passed, **11 failed**: one real leftover, fixed and passing; 10 stop at the missing GEN-019 record |
| Build; lint; type check; `generate`; `validate`; `reconcile` | 2.13.0 | pass |
| Residency; Graph scopes | 2.13.0 | pass (12 processing locations unrecorded, none added) |
| Gate G4 | - | **stale**: G3 for `plan.md`, `quickstart.md`, `risk-answer-key.schema.json`, `risk-screens-ui.md`; G4 for `tasks.md` |
| Secret scan | - | **not run by the agent.** The coordinator's covers up to `87653c5` only |
| Speed check | 2.10.0 (earlier) | 2 passed; the 95% measure is deferred (WVR-PERF-01) |

The full runs came before the last small edits (two style rules, one config id, comments and schema titles); the rows
after them say what was run again.

Not shown by this evidence: access rules, column security and the real record store. The mocks are early warning only;
see `sandbox-handoff.md`.

## 6. Open items

| Item | Owner |
|---|---|
| Commit the merge; write the two review records; run `npm test` on 2.13.0; then tick T018 and T091 | coordinator, product owner |
| Secret scan of everything after `87653c5` | coordinator |
| Decide the test-first gap (section 3) | code owners |
| Approve CR-F023-06: Home's card is a 5 × 5 grid with counts only and no trust facts | product owner, F-051's owner |
| Confirm the new words: "too long" (M-27) and the Home card's (M-28) | product owner |
| Re-approve G3 and G4 (section 5) | coordinator |
| DEC-F023-15: a risk is marked by icon tile and the word "Risk", not a type strip | product owner |
| Spec wording: FR-030 "type strip"; SC-011 "0 counts" (the card shows no count); the "duplicate" edge case | product owner |
| Accept the five baseline ids with no test | tech lead |
| Allow the word "rating" in the risk screens only; add a "Risk matrix" pattern; two phone follow-ups (section 7) | design-system owner |
| E09 writing audit of the agent-written pack text in `data/synthetic/config/risk-plan.json` (OI-F023-06) | reviewer |
| "Hub user" shows for an owner until the internal-people sync has run, and for an administrator with no other role | code owners; F-034 |
| A retried create in F-014 can make a second record after "could not confirm" | F-014's owner |
| The G6 pack is out of date and says so; converge again after G5 | coordinator |
| Other open items OI-F023-01 to -11 (`plan.md`) and every `ASSUMPTION:` in the notes | their owners |

## 7. Screens beside their targets (FR-030, SC-010)

The target is `specs/051-design-system-families-for/design/target.html` with `design/design-system.md`. The target page
draws only Home and the stakeholder list, so each screen is set beside F-051's accepted picture of the same pattern
(`specs/051-design-system-families-for/evidence/after/`, 1280 px wide; F-023's are 1440 px).

All 46 pictures were retaken after the F-016 merge. Owners and "Escalated by" show synthetic people's names. The builder
looked at every screen and dialog, though not at each file (not every one at both widths and in every colour set).
Phone pictures (390 px) are in `specs/023-risk-and-escalation-register/evidence/screens/`.

### Differences seen

| # | Difference | State |
|---|---|---|
| 1 | Register filters sat on the canvas, not in a card | Fixed |
| 2 | Description and Actions had no space above them | Fixed |
| 3 | A "Sensitive" badge could drop under the row's icon | Fixed |
| 4 | Long sensitivity and escalation labels wrapped into tall ovals | Fixed (the escalation flag still wraps on a phone, so more of it shows) |
| 5 | The Home card had no picture at 1440 px, and said "Add a filter" | Fixed |
| 6 | The matrix has no target picture; no pattern exists for it yet | Design-system owner to accept |
| 7 | Phone: a long word in a title can break mid-word | Left: the title is the shared record header's. Follow-up |
| 8 | Phone: tables scroll sideways; the matrix's table twin wraps "2 risks" and its Band column starts off-screen | Left: the shared list table. A phone card view would be a new pattern. Follow-up |
| 9 | Phone full-page pictures show the bottom bar part way down | Not a fault: it is fixed to the window |
| 10 | The Home card's grid has no row or column numbers, only "Likelihood across, consequence up" | Left, as F-051's card has none; the register's matrix has them |

### Light

| Screen and target section | F-023 | Target |
|---|---|---|
| Home "Open risks" card — §10 | ![Home card](../../../specs/023-risk-and-escalation-register/evidence/screens/home-open-risks-light-1440.png) | ![Home](../../../specs/051-design-system-families-for/evidence/after/shell-home-light.png) |
| Register, table — §9 list; target panel 2 | ![Risk register table](../../../specs/023-risk-and-escalation-register/evidence/screens/register-table-light-1440.png) | ![Stakeholder list](../../../specs/051-design-system-families-for/evidence/after/register-stakeholder-list-light.png) |
| Register, matrix — §9 frame, §6 colours | ![Risk matrix](../../../specs/023-risk-and-escalation-register/evidence/screens/register-matrix-light-1440.png) | ![Stakeholder list](../../../specs/051-design-system-families-for/evidence/after/register-stakeholder-list-light.png) |
| Escalated risks — §9 list | ![Escalated risks](../../../specs/023-risk-and-escalation-register/evidence/screens/escalated-risks-light-1440.png) | ![Stakeholder list](../../../specs/051-design-system-families-for/evidence/after/register-stakeholder-list-light.png) |
| Risk page — §12.1 record page | ![Risk page](../../../specs/023-risk-and-escalation-register/evidence/screens/risk-page-light-1440.png) | ![Person page](../../../specs/051-design-system-families-for/evidence/after/register-person-page-light.png) |
| New risk — §12.4 form | ![New risk](../../../specs/023-risk-and-escalation-register/evidence/screens/new-risk-light-1440.png) | ![New person](../../../specs/051-design-system-families-for/evidence/after/register-new-person-form-light.png) |
| Edit risk — §12.4 form | ![Edit risk](../../../specs/023-risk-and-escalation-register/evidence/screens/edit-risk-light-1440.png) | ![New person](../../../specs/051-design-system-families-for/evidence/after/register-new-person-form-light.png) |
| Escalate — §8 dialog | ![Escalate dialog](../../../specs/023-risk-and-escalation-register/evidence/screens/escalate-dialog-light-1440.png) | ![Confirm dialog](../../../specs/051-design-system-families-for/evidence/after/register-confirm-dialog-light.png) |
| Clear escalation — §8 dialog | ![Clear escalation dialog](../../../specs/023-risk-and-escalation-register/evidence/screens/clear-escalation-dialog-light-1440.png) | ![Confirm dialog](../../../specs/051-design-system-families-for/evidence/after/register-confirm-dialog-light.png) |
| Close — §8 dialog | ![Close dialog](../../../specs/023-risk-and-escalation-register/evidence/screens/close-dialog-light-1440.png) | ![Confirm dialog](../../../specs/051-design-system-families-for/evidence/after/register-confirm-dialog-light.png) |
| Archive — §8 dialog | ![Archive dialog](../../../specs/023-risk-and-escalation-register/evidence/screens/archive-dialog-light-1440.png) | ![Archive dialog](../../../specs/051-design-system-families-for/evidence/after/register-archive-dialog-light.png) |
| Change owner — §8 owner picker | ![Change owner dialog](../../../specs/023-risk-and-escalation-register/evidence/screens/change-owner-dialog-light-1440.png) | ![Owner picker](../../../specs/051-design-system-families-for/evidence/after/register-owner-picker-light.png) |
| Add person — §8 dialog | ![Add person dialog](../../../specs/023-risk-and-escalation-register/evidence/screens/add-person-dialog-light-1440.png) | ![Move dialog](../../../specs/051-design-system-families-for/evidence/after/register-move-dialog-light.png) |
| Remove person — §8 dialog | ![Remove person dialog](../../../specs/023-risk-and-escalation-register/evidence/screens/remove-person-dialog-light-1440.png) | ![Confirm dialog](../../../specs/051-design-system-families-for/evidence/after/register-confirm-dialog-light.png) |
| Link issue — §8 dialog | ![Link issue dialog](../../../specs/023-risk-and-escalation-register/evidence/screens/link-issue-dialog-light-1440.png) | ![Move dialog](../../../specs/051-design-system-families-for/evidence/after/register-move-dialog-light.png) |
| Link interaction — §8 dialog | ![Link interaction dialog](../../../specs/023-risk-and-escalation-register/evidence/screens/link-interaction-dialog-light-1440.png) | ![Move dialog](../../../specs/051-design-system-families-for/evidence/after/register-move-dialog-light.png) |
| Unlink — §8 dialog | ![Unlink dialog](../../../specs/023-risk-and-escalation-register/evidence/screens/unlink-dialog-light-1440.png) | ![Confirm dialog](../../../specs/051-design-system-families-for/evidence/after/register-confirm-dialog-light.png) |

### Dark and contrast

| Screen | F-023 | Target |
|---|---|---|
| Register table, dark | ![Register table, dark](../../../specs/023-risk-and-escalation-register/evidence/screens/register-table-dark-1440.png) | ![Stakeholder list, dark](../../../specs/051-design-system-families-for/evidence/after/register-stakeholder-list-dark.png) |
| Register table, contrast | ![Register table, contrast](../../../specs/023-risk-and-escalation-register/evidence/screens/register-table-contrast-1440.png) | ![Stakeholder list, contrast](../../../specs/051-design-system-families-for/evidence/after/register-stakeholder-list-contrast.png) |
| Register matrix, dark | ![Risk matrix, dark](../../../specs/023-risk-and-escalation-register/evidence/screens/register-matrix-dark-1440.png) | ![Stakeholder list, dark](../../../specs/051-design-system-families-for/evidence/after/register-stakeholder-list-dark.png) |
| Register matrix, contrast | ![Risk matrix, contrast](../../../specs/023-risk-and-escalation-register/evidence/screens/register-matrix-contrast-1440.png) | ![Stakeholder list, contrast](../../../specs/051-design-system-families-for/evidence/after/register-stakeholder-list-contrast.png) |
| Risk page, dark | ![Risk page, dark](../../../specs/023-risk-and-escalation-register/evidence/screens/risk-page-dark-1440.png) | ![Person page, dark](../../../specs/051-design-system-families-for/evidence/after/register-person-page-dark.png) |
| Risk page, contrast | ![Risk page, contrast](../../../specs/023-risk-and-escalation-register/evidence/screens/risk-page-contrast-1440.png) | ![Person page, contrast](../../../specs/051-design-system-families-for/evidence/after/register-person-page-contrast.png) |

## 8. Changes to earlier features and tests

- Test expectations changed where F-023 changes the fact they state: table count, the S&E lead's `approve` right, the
  quick-create menu, F-014's category list.
- Time limits raised: the F-013 probe test (4 to 7 minutes, then 10 after the merge) and the access offline child run
  (7 to 15 minutes). Assertions are unchanged.
- Shared web code: F-013's "More actions" focus, `RecordActions`, `useMayCreate`, the request sender, F-014's owner
  picker and person page ("Open risks only"), an optional focus handle on the shared `TextArea`, and the Home card
  registry.
- F-051's `data-model.md` §2.2 and `contracts/families-ui.md` (CR-F023-06).
- One hand edit to the data generation log, explained in the notes under "The temporary pack, and one hand edit".

## How to read this change

1. `contracts/risk-bff.openapi.yaml` (19 doors) and `contracts/risk-screens-ui.md` (screens and messages).
2. Store: `packages/canonical-model/`, `connectors/record-store/`, mock rules RS-20 and RS-21.
3. Who may escalate: `packages/access-model/`, then `services/bff/src/risks/escalation.ts`.
4. A read: `api/risk-door-registry.ts` → `api/risk-doors.ts` → `risks/risk-lists.ts` or `risks/risk-page.ts`.
5. A write: `api/risk-write-call.ts` holds the shared steps; then the write, escalation and link doors.
6. Screens: `apps/web/src/features/risks/`, starting at `RiskRegisterPage.tsx` and `RiskRecordPage.tsx`.
7. Home card: `risk-home-card.ts` and `use-open-risks-card.tsx`.
8. Test data: `data/synthetic/config/risk-plan.json`.
9. The merge with F-016: the file-by-file table in the notes.

An escalation writes the risk, its history row and its event row together or not at all. A hidden record and a missing
record get the same reply everywhere.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | as merged | `78ee5719561f` |
| `governance/baseline/BASELINE-MANIFEST.md` | as merged | `11ac1faacfb9` |
| `design/design-system.md` | as merged | `36081df7bf72` |
| `specs/023-risk-and-escalation-register/spec.md` | approved | `48f3da5ac64c` |
