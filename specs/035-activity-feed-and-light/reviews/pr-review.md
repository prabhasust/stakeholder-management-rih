# Independent review: pr gate

Pass: 1

Blocking findings: 2

Gate state (relied on, not re-approved here): `check_gate.py --gate G4 --feature 035` fails only on STALE approvals. Listed first for the approver:
- G3 STALE: `quickstart.md`, `threat-model.md`, `contracts/activity-answer-key.schema.json`, `contracts/activity-bff.openapi.yaml`, `contracts/activity-screens-ui.md`. The notes tie these to T001, T020/T022 and T081 (expected). `quickstart.md` and `threat-model.md` were also edited in run 9 (pack and rule numbers only, COORD-06).
- G4 STALE: `tasks.md` changed by more than ticking boxes. A "Phase 12: Convergence" section with T085 was appended (by the convergence run). The approver re-approves it at this gate.

Not ruled on by this review: build, the full `npm test`, the browser specs and gitleaks. I ran only the checks below (Observed).

## Blocking
- `tests/system/relationship-budgets.test.ts` (NFR-001, TS-33): 3 of 9 tests fail on this branch (`listNeedsAttention` makes 70 store calls against a budget of 62, for both the Home row and the full list; the holder register list adds more than 3 calls). The G5 pack calls this "Inferred, not F-035's", and the notes say "not proved against the base". It is not proved. F-035 grew the pack (2.24.0) and the store, and these counts depend on seeded rows. The run touched none of F-025's code. Approving now would pass a red NFR-001 budget with the cause unknown. Fix: run this file on the base branch (without F-035's pack) and record the result. If it passes there, F-035's pack or activity writes are the cause and must be fixed. If it fails there too, a person decides to waive it, citing the base failure.
- `specs/035-activity-feed-and-light/tasks.md` and G5/G6 packs: the feature is not complete. T002, T073, T074, T076, T083, T084 and T085 are unticked. SC-008 (95% of page loads within 3 s) has no run, only a waiver (WVR-PERF-01). T083, the security scan (gitleaks), did not run, and AGENTS.md requires all five checks before "done". `DEC-F035-COORD-04` (post cards) is an owner decision with no spec, plan, task or change request, and it is not built. Approving the code gate as it stands would leave an owner decision undelivered and T083 and T084 undecided. Fix: a person decides whether the post cards are in this PR (then a CR and tasks first) or deferred (record that), runs gitleaks, and decides whether T076 stays waived.

## Worth fixing
- `tests/system/activity-door-inventory.test.ts`: T085 (a test naming FS-DQ-05, the weekly digest being out of scope) is not written. It is the only requirement without a test. Low severity.
- `tests/unit/design-words.test.ts`: fails on F-025's HomeBoard wording. The run did not touch the test or `apps/web/src/features/home`, so it is not F-035's, but the PR gate stays red until someone owns it. `start-command` (port 3000) and `accountability-offline` (no `main` ref in the worktree) are environment failures reported as not F-035's. I did not re-run them.
- `test-results/interaction-store-calls.json` and `test-results/register-duplicate-timing.json` are modified tracked files, residue of the test run (they hold timings). Restore them (`git checkout -- test-results`) so they stay out of the PR. The pack already says so.
- The branch holds uncommitted work: `MentionAction.tsx`, the new `MentionDialog.tsx`, the answer-key and generator changes, test expectation changes, notes, `uat.md` and the G6 pack. AGENTS.md asks for one task per commit (`T### [FR-###] summary`). Commit before the merge so the diff is reviewable by task.
- `plan.md`, `data-model.md`, `research.md`, `test-strategy.md`, `sandbox-handoff.md` and the ADRs still say RS-25/RS-26 and pack 2.18.0 (COORD-06). The renumbering is undone, so a reader of the plan gets the wrong ids. A person decides who edits them.
- Test expectations changed to follow the pack (`framework-pack-items`, `accountability-pack`, `ai-capture-pack-safety`, `f010-fixture-profiles`, `interaction-pack-items`, `capture-many-attachments`, the `messaging-seed` fixture re-recorded). The notes give a reason for each, and I found nothing that weakens a check. Still, a re-recorded seed fixture and the "first set of 43 writes" expectation are cheap to wave through. Review them in the diff.
- `data/synthetic/access-answer-key.ts` (`PARTY_COLUMNS`, `isNotAPartyTo`): the key's own copy of the party-only rule is a second copy of the rule the mock holds. This is as decided (COORD-05) and `access-mock-parity` passes, but it can drift. The pack says it is early warning, not proof, so the real-service evidence for access (NFR-INT-11, sandbox) is still a person's job.
- The `MentionAction.tsx` / `MentionDialog.tsx` split is a clean, small move done to bring `bundle-size` under budget. Readable. The comment in each file says why (RD rules met). No finding.
- Browser specs were not re-run after the lazy-load change. The pack says so. Run `npm run test:e2e:activity` once before merge.

## Checked and found sound
- Observed: `npm run type-check` passed. `npm run lint` passed (token-use 0 findings).
- Observed: 17 files, 288 tests passed, covering `tests/unit/activity*`, `activity-feed`, `activity-sensitivity`, `activity-pack`, `activity-answer-key`, `access-mock-parity`, `access-plants`, `f009-pack` and `framework-pack-items`. This includes feed items, order and ids equal to the answer key for every seeded user, with paging and no counts.
- The pack output matches the spec: `activity-pack.test.ts` and `activity-answer-key.test.ts` compare produced counts with the plan (FR-029 to FR-032, SC-009), and `activity-feed.test.ts` checks the key against the live feed for every seeded user.
- Protected files: the run's own diff touches no `.github/`, `.claude/`, `AGENTS.md`, `CLAUDE.md`, standards, harness or baseline file. The `governance/approvals/035-*`, pack and stop-note files differ from the base branch from earlier coordinator commits (`chore(F-035)`), not from this builder; I did not treat that as a finding.
- No secret, real data, non-Australian region or `live` connector turned up in the changed code I read. The mention dialog sends only recipient ids, with no free text (FR-015).
- Lazy dialog change: the button keeps its own `offered` check and the dialog loads on first press. Failure keeps the dialog open and does not show "Sent" (FR-016).

## Assumed defaults for the approver
| Default | Where | Note |
|---|---|---|
| The access key treats follow, mention and noted-mark rows as party-only | notes, run 9 | Follows ADR-F035-03; the hub and the mock were not loosened. |
| The activity key reads the records seed including F-026's accountability items | notes, run 9 | The feed reads every commitment in the store, so the key must too. |
| WVR-PERF-01 defers T076 | pack section 4 | Waiver exists in prior packs; the approver confirms it covers SC-008 here. |
