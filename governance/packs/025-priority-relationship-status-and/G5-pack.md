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
- **A. T090, speed of needs attention (NFR-001).** `listNeedsAttention` makes 100 or more store calls against a budget of 62, and loads in 4.4 to 9.5 s against 3 s (Home with its row 5.5 to 6.5 s). Other screens are within budget. Options: (a) accept for G5 and carry a fix; (b) a CR for a cheaper last-contact read (recommended); (c) a per-batch cache. The budgets test is left failing on purpose.
- **B. F-016 timeline tests fail on pack 2.16.0 (real).** F-025's stale-case interactions (ids from 9501) sit on stakeholders whose F-016 key lists none: `interaction-timeline`, `interaction-filters`, `interaction-organisation-timeline`, `interaction-timeline-every-user`, `earlier-features-on-pack-2-8`. Options: the F-016 key counts them, or F-025 places them where F-016 does not read, or those tests ignore F-025 items. Needs a CR (pack and key change). Not changed.
- **C. F-025 FR-008 against F-051 T-51-07 (G02).** One entry per request (F-025) against "the count read leaves the list's trace" (F-051). Fails `theme-threats` and `count-by-organisation-type`. Not weakened. Recommended: the owner of T-51-07 updates it, with the count door checked by the security lead.
- **D. gitleaks not run.** The command needs approval in this environment. T096 is not ticked.

## 5. Other items for the pack
- E09 writing-audit check (OI-F025-05): `data/synthetic/answer-key/writing-audit.json` regenerated; review it.
- DEC-F025-10 outcome: CR-F025-03, relationship chip and filter replace F-014's record-status chip and filter; two F-014 tests and `register-person-page` were changed to match (see notes).
- P8 and OI-F025-01 remain open. OI-F025-04 open. Proposed glossary terms (OI-F025-07) are listed in the notes; the glossary is human-owned.
- Plan documents changed by tasks (G3 will show STALE; re-approve here): `architecture.md`, `threat-model.md`, `connector-impact.md`, `quickstart.md`, `contracts/relationship-screens-ui.md`.
- Earlier-feature test files edited as side effects (additive): `scripts/list-routes.ts`, `design-banned-patterns`, `records-mock-rules`, `record-validation-reference`.
- Not caused by F-025 and left: `f009-pack` (committed scenario files cite review R11, the generator builds R12), and 5 s timeouts or a busy port on this machine (`identity-seed-review`, `internal-people-sync`, `start-command`).
- The 95% speed measure is deferred under WVR-PERF-01.

## 6. Checks (this session)
build ✔ (earlier in run) · lint ✔ · type-check ✔ · residency ✔ · graph-scopes ✔ · scan not run (gitleaks) · test ✘ (full run: 47 failed first time; remaining red listed above) · e2e relationship 49/50, 1 flaky.

## 7. Recommendation (agent's, not a decision)
Do not pass G5 yet. Decide A to C, run the secret scan, then re-run the full suite on a quiet machine.
