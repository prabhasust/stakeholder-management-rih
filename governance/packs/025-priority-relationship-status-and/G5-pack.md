<!-- id: F15 | version: 2.0.0 | stage: implement -->
# G5 pack — F-025 Priority, relationship status and heat map — prepared by agent for human review

**Needs input.** The build is in place and mostly green, but four items below need a person's decision before G5 can pass. Nothing here is a decision; it is the agent's account.

## 1. What you are approving
Branch `sdd/F-025`, uncommitted working tree on top of `96f6686f`. Main parts (paths in `specs/025-priority-relationship-status-and/implementation-notes.md`, "How to read this change"):
- BFF: 13 doors under `/api/v1/relationships` (`services/bff/src/api/relationship-*.ts`, `services/bff/src/relationships/`), one-entry opinion-read logging (`access-logging-steps.ts` `loggedAsOpinionRead`, `relationships/opinion-read-log.ts`), changes to F-014's register list.
- Web: `apps/web/src/features/relationships/` (assessment form and history, priority list, map, heat map, needs attention, Home row), register chip and filter in place of the record-status chip (CR-F025-03).
- Data: pack 2.16.0 (`data/synthetic/**`), relationship answer key, store rule RS-22 (`mocks/record-store`).
- Tests: system, security, unit, integration, 12 browser specs, a performance spec; 84 screenshots in `evidence/screenshots/`.
- Documents: run book, release notes, sandbox hand-off, plan documents (appended "As built (T094)"), `docs/architecture/architecture.md` 19.8.
Hashes: not computed by the agent; take them from `git` at approval.

## 2. Summary
1. All 13 doors, the form, history, priority list, map, heat map, needs-attention list and Home row are built and tested in simulated mode.
2. Access: assessment values are opinion fields; a person without the column profile sees "Hidden" and gets no count, order or placement.
3. Each request that returns assessment values writes one access-log entry with field names and count, never a value.
4. Browser: 49 of 50 relationship specs passed in the full run; the one failure (register status filter) passed on its own re-run (3 of 3), so treat it as flaky until seen again.
5. Not green: items A to C below, and the secret scan did not run.

## 3. Trace coverage
Traceability run: only FS-R2-09, FS-R2-11 and FS-RPT-01 have no test. They are out of scope here (Release 2, F-027). **Observed.**

## 4. Decisions needed (stop items)
PR feedback 1 (coordinator, DLG-001) decided A to C; they are built (see `implementation-notes.md`, "PR feedback 1 applied", and `architecture/CR-F025-08…10`; the feedback's CR-F025-04/05/06 numbers were already in use, so these are 08, 09, 10).
- **A. T090 (CR-F025-08), done.** `listNeedsAttention` 232 to 39 store calls (budget 62 kept); register list of 25 cards 209 to 32. The 3 s quick loads are recorded, not a gate (WVR-PERF-01), and are **not better** (needs attention 5.9 to 9.5 s on a busy machine); the end-to-end speed pass before F-036 decides.
- **B. F-016 timelines (CR-F025-10), done.** The two stale cases moved to other people; four F-016 suites pass unchanged; `earlier-features-on-pack-2-8` fails only on `f009-pack` (not F-025, see T103).
- **C. FR-008 against T-51-07 (CR-F025-09), done.** The count door writes the same one summary entry; tests updated and shown to fail when it writes nothing or a value. **For the product owner:** check the count door's entry.
- **D. gitleaks not run** (coordinator's). T096 not ticked. No `npm run foundation-scan` script exists; its test file passed within `tests/security`.
- **Still for the product owner:** CR-F025-01, Q2 and Q3/D12.
- **E. Still red, not F-025:** `f009-pack` (T103, needs a person to run the generator), and on this machine `identity-seed-review`, `internal-people-sync`, `start-command` (timeouts, busy port).

## 5. Other items for the pack
- E09 writing-audit check (OI-F025-05): `data/synthetic/answer-key/writing-audit.json` regenerated; review it.
- DEC-F025-10 outcome: CR-F025-03, relationship chip and filter replace F-014's record-status chip and filter; two F-014 tests and `register-person-page` were changed to match (see notes).
- P8 and OI-F025-01 remain open. OI-F025-04 open. Proposed glossary terms (OI-F025-07) are listed in the notes; the glossary is human-owned.
- Plan documents changed by tasks (G3 will show STALE; re-approve here): `architecture.md`, `threat-model.md`, `connector-impact.md`, `quickstart.md`, `contracts/relationship-screens-ui.md`.
- Earlier-feature test files edited as side effects (additive): `scripts/list-routes.ts`, `design-banned-patterns`, `records-mock-rules`, `record-validation-reference`.
- Not caused by F-025 and left: `f009-pack` (committed scenario files cite review R11, the generator builds R12), and 5 s timeouts or a busy port on this machine (`identity-seed-review`, `internal-people-sync`, `start-command`).
- The 95% speed measure is deferred under WVR-PERF-01.

## 6. Checks (this session)
build ✔ · lint ✔ · type-check ✔ (this session, 10 Dec) · security tests ✔ (774 passed, one load failure passed alone) · gitleaks not run · residency, graph-scopes not run this round · test ✘ (full run once: 13 files failed; all but `f009-pack` and three machine-load files passed alone; see notes) · browser specs: see the notes line for the result.

## 7. Recommendation (agent's, not a decision)
A to C are built. Remaining before G5: a person runs `generate-change-scenarios.ts` (T103), the coordinator runs gitleaks, and the speed pass is deferred.
