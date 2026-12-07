# G5 pack — F-023 risk and escalation register — prepared by agent for human review

**Needs input.** 91 of 94 tasks are ticked. **T018, T089 and T091 are open**, so this is not yet the final pack:

- T018 and T091 run in a short round after F-016 merges (coordinator instruction, 8 Dec). T018 takes pack 2.13.0.
- T089's secret scan is done: **Observed by the coordinator** (section 5).
- **This pack predates pr feedback 1** apart from the secret scan. The Home card (FR-031) is now built and other points
  are fixed; see `specs/023-risk-and-escalation-register/implementation-notes.md`. The closing round refreshes the pack.
- There is a test-first gap for you to decide (section 3).
- Three screen differences are now fixed, but **the pictures in section 7 still show them** (retaking was refused).

## 1. What you are approving

The files of `sdd/F-023`. The workflow's snapshot commits hold the work; the agent made no commit. The 08:31 and 08:46
snapshots hold a temporary test pack (2.11.0); the working tree is back at 2.13.0.

Paths are under `specs/023-risk-and-escalation-register/` unless they start with another folder.

| File | SHA-256 (first 12) |
|---|---|
| `spec.md` (not changed) | `48f3da5ac64c` |
| `plan.md` | `a35a59826a70` |
| `tasks.md` (ticks, and the converge step's Phase 12) | `ca86033595e0` |
| `implementation-notes.md` | `91a125a68d72` |
| `traceability.md` | `1727f0c83102` |
| `contracts/risk-bff.openapi.yaml` | `e24640e6265a` |
| `sandbox-handoff.md` | `241dfbc90e81` |
| `docs/runbook-f023.md` | `0ed656a6c8c8` |
| `docs/release-notes/F-023.md` | `d3023e81253a` |
| `data/synthetic/seeds/sys-001.json` (for review GEN-018) | `031260978463` |
| `data/synthetic/seeds/sys-001-changes.json` (for review GEN-009-R8) | `bdd177f537f3` |

## 2. Summary

1. A risk register with table and matrix views, a risk page, create and edit, owner change, close and archive.
2. Escalation to ELT or Board and clearing it, with history and one event per escalation; people, issue and interaction
   links.
3. One new right (the S&E lead may escalate; a risk's owner may too) and three new record tables, in the mock only.
4. The pack is 2.13.0 with 59 risks, 3 escalated.
5. Everything ran in simulated mode, with synthetic data.

**This round (convergence):**

| Task | Result |
|---|---|
| T092 | Test-first gap reported (section 3) |
| T093 | All 735 expected allow and refuse results in the answer key run through their doors; all match |
| T094 | 47 escalation events, 79 ratings (and 60 refusals) and 16 linked person pages match the key |
| T095 | Text over the limit is now named beside its field: "The title can be up to 200 characters. Shorten it." These words are new; **please confirm them** |
| T096 | Screenshots beside their targets (section 7) |
| T097 | A role-filtered request now shows that a hidden link never makes a match |

## 3. Test-first gap (Constitution P10) — your decision

For these tests no failing run was seen before the code they test. None was recorded after the fact.

| Task | Test | What happened |
|---|---|---|
| T030 | `tests/system/risk-read.test.ts` | Only a passing run is recorded |
| T067 | `tests/system/risk-owner-change.test.ts` | First run against doors already built |
| T068 | `tests/system/risk-lifecycle.test.ts` | First run against doors already built |
| T072 | `tests/e2e/risk-page.spec.ts` | No failing run recorded before the page was built |
| T077 | `tests/e2e/risk-links.spec.ts` | The dialogs were built with T073, before the spec ran |

The tests of T093, T094 and T097 also check behaviour already built. Each failed against a planted fault, which shows it
can fail; it is not a test-first record.

## 4. Trace coverage

- Every requirement has a task and every task a trace id.
- `check_traceability.py --stage implement` **fails** (run in this round): no test cites FS-NOT-04, FS-POS-02,
  FS-R2-02, FS-RPT-01 or FS-SOC-03. They are carried to other features. No empty citation was added.
- **FR-031, Story 2 scenario 6, SC-011 and TS-39 are not met** (OI-F023-12). The script does not show this.

## 5. Check results (Observed)

No independent E-review was run by the builder (A1 rule 11).

**Test pack:** at 2.13.0 the system does not start until the review records exist. System and browser tests ran on a
temporary 2.11.0, whose identity seeds have exactly the hashes a person approved (GEN-017, GEN-009-R7).

| Check | Pack | Result |
|---|---|---|
| Changed-file tests (`--changed chore/sdd-factory-setup`) | 2.11.0 | 423 files passed, **13 failed** (19 tests) |
| ...the 12 of those that state the pack version, run again | 2.13.0 | all pass (225 tests) |
| ...the thirteenth, `risk-offline` | 2.13.0 | Its run list was missing the new suites: fixed, and that case passes. **The suite as a whole has not passed**: it needs the system at 2.13.0 (T018) |
| Risk browser specs and the smoke set | 2.11.0 | 166 passed, 47 skipped |
| `tests/security` | 2.11.0 | 527 passed |
| Build; lint; type check; `validate`; `reconcile` | 2.13.0 | pass |
| Residency; Graph scopes | 2.13.0 | pass (12 processing locations unrecorded, none added) |
| Gate G4 | - | G3 stale only for documents the tasks told the builder to update |
| Secret scan, **Observed by the coordinator**, 8 Dec 09:44 to 09:45 local, gitleaks 8.30.1 with `.gitleaks.toml` | - | `chore/sdd-factory-setup..HEAD`, 34 commits to `87653c5`: no leaks. The then uncommitted G6 pack, `tasks.md`, `uat.md` and `reviews/pr-review.md`: no leaks. Changes made after that time are not covered |
| Full `npm test` | - | **not run this round**; it runs with the final pack |
| Speed check | 2.10.0 (earlier round) | 2 passed; the 95% measure is deferred (WVR-PERF-01) |

An earlier full browser run (2.10.0) had one failure, `register-tree` "a renamed unit" (an F-014 spec,
`route.fetch: Test ended`). It passed alone. Whether it happens without F-023 was not checked.

Not shown by this evidence: access rules, column security and the real record store. The mocks are early warning only;
see `sandbox-handoff.md`.

## 6. Open items

| Item | Owner |
|---|---|
| After F-016 merges: T018 (pack 2.13.0, with GEN-018 and GEN-009-R8 reviews), then T091 with the full `npm test` | coordinator, product owner |
| Scan the commits made after `87653c5` for secrets before the merge | coordinator |
| Decide the test-first gap (section 3) | code owners |
| Retake the pictures and look at the fixed screens (section 7) | coordinator, product owner |
| Confirm the new "too long" messages (T095) | product owner |
| Re-approve G3 for `plan.md`, `quickstart.md`, `risk-answer-key.schema.json`, `risk-screens-ui.md` | coordinator |
| Accept that FR-031 is not met, or plan the Home card (OI-F023-12) | product owner |
| DEC-F023-15: a risk is marked by icon tile and the word "Risk", not a type strip | product owner |
| Spec wording: FR-030 "type strip", FR-031, the "duplicate" edge case | product owner |
| Allow the word "rating" in the risk screens only; add a "Risk matrix" pattern | design-system owner |
| E09 writing audit of the agent-written pack text in `data/synthetic/config/risk-plan.json` (OI-F023-06) | reviewer |
| Screens show "Hub user" for an owner until the internal-people sync has run, and for an administrator with no other role | code owners; F-034 |
| Slow tests close to or over the 5 s limit | code owners |
| `tests/unit/zz-debug-t016.test.ts` is on the base and writes `test-results/debug-t016.txt`. Not F-023's; left as is | code owners |
| Other open items OI-F023-01 to -11 (`plan.md`) and every `ASSUMPTION:` in the notes | their owners |

## 7. Screens beside their targets (FR-030, SC-010)

The target is `specs/051-design-system-families-for/design/target.html` with `design/design-system.md`. The target page
draws only Home and the stakeholder list, so each screen is set beside F-051's accepted picture of the same pattern
(`specs/051-design-system-families-for/evidence/after/`, 1280 px wide; F-023's are 1440 px).

F-023's pictures were taken before the final F-051 merge, which changed the top bar's widths and the stakeholder table's
chip spacing. They were not retaken: the capture needs a setting this run was refused. Phone pictures (390 px) are in
`specs/023-risk-and-escalation-register/evidence/screens/` and are not set side by side.

### Differences seen

Seen by the builder in the register table, matrix, escalated list, risk page, new risk and escalate dialog. The other
pictures were not looked at again in this round.

| # | Difference | State |
|---|---|---|
| 1 | Register: the filters sat on the canvas, not in a white card as on the stakeholder list | **Fixed** after the pictures |
| 2 | Risk form: Description and Actions had no space above them | **Fixed** after the pictures |
| 3 | Register: a "Sensitive" badge could drop under the row's icon | **Fixed** after the pictures |
| 4 | The matrix has no target picture; no pattern exists for it yet | Design-system owner to accept |

Each of 1 to 3 has a browser case that failed before the fix and passes after it. **Nobody has looked at the fixed
screens**: the pictures below are the old ones. To retake them, on a pack the system can start:
`RISK_SHOTS=take npm run test:e2e -- risk-screenshots`.

**Latest run, after the fixes** (this replaces the browser row in section 5): risk specs and the smoke set on the
temporary 2.11.0, 169 passed, 47 skipped. Build, lint, type check, `validate`, `reconcile`, residency and Graph scopes
pass at 2.13.0. Web, risk unit, design and security tests at 2.13.0: 139 files passed, **13 failed**, all in
`tests/security`; four run again stop at the missing GEN-018 review (the same for the other nine is inferred). The 09:16
snapshot commit also holds the temporary pack.

### Light

| Screen and target section | F-023 | Target |
|---|---|---|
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

Listed under "Decisions taken by default" and "How to read this change" in the notes. The ones to look at:

- Test expectations changed where F-023 changes the fact they state: table count, the S&E lead's `approve` right, the
  quick-create menu, F-014's category list.
- The F-013 probe test's time limit went from 4 to 7 minutes.
- Shared web code: F-013's "More actions" focus, `RecordActions`, `useMayCreate`, the request sender, F-014's owner
  picker and person page ("Open risks only"), and now an optional focus handle on the shared `TextArea`.

## How to read this change

1. `contracts/risk-bff.openapi.yaml` (19 doors) and `contracts/risk-screens-ui.md` (screens and messages).
2. Store: `packages/canonical-model/`, `connectors/record-store/`, mock rules RS-20 and RS-21.
3. Who may escalate: `packages/access-model/`, then `services/bff/src/risks/escalation.ts`.
4. A read: `api/risk-door-registry.ts` → `api/risk-doors.ts` → `risks/risk-lists.ts` or `risks/risk-page.ts`.
5. A write: `api/risk-write-call.ts` holds the shared steps; then the write, escalation and link doors.
6. Screens: `apps/web/src/features/risks/`, starting at `RiskRegisterPage.tsx` and `RiskRecordPage.tsx`.
7. Test data: `data/synthetic/config/risk-plan.json`.
8. This round: `fieldProblems` in `risk-form-values.ts`; `tests/support/risk-outcomes.ts` turns each answer-key outcome
   into a request, and the two `tests/system/risk-answer-key-*.test.ts` files compare the replies.

An escalation writes the risk, its history row and its event row together or not at all. A hidden record and a missing
record get the same reply everywhere.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `.specify/memory/constitution.md` | as on the branch | `973481983343` |
| `governance/baseline/BASELINE-MANIFEST.md` | as on the branch | `11ac1faacfb9` |
| `design/design-system.md` | as on the branch | `36081df7bf72` |
| `specs/023-risk-and-escalation-register/spec.md` | approved | `48f3da5ac64c` |
