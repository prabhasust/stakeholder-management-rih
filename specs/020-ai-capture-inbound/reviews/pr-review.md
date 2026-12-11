# Independent review: pr gate

Pass: 1

Blocking findings: 5

Scope note: the branch is 135 files / ~4,000 lines against the merge base (`273aa887`). I ran type-check and lint (both pass) and re-ran the files the implementer reported as red. I did not run the full `npm test`, the browser specs or the security scan (AGENTS.md names no command for it). Evidence below is **Observed** unless marked **Inferred**.

G3 is expected to report STALE for the plan documents the tasks told the implementer to update. They are listed in `implementation-notes.md` ("Plan documents updated, in one list"): the F-020 contracts (`ai-capture-bff.openapi.yaml`, `assistant-capture-proposal.schema.json`, `ai-capture-seed.schema.json`, `assistant-capture-proposal-port.md`), `connector-specification-update.md`, `nfr-verification-plan.md`, `docs/architecture/architecture.md` section 20, and other features' contracts (F-005, F-006, F-009, F-019, F-003). A person re-approves them at this gate. Whether G4 is STALE because of more than box ticks in `tasks.md` was not run; tasks T088 to T091 were added to `tasks.md` after approval, so expect it.

## Blocking
- `specs/020-ai-capture-inbound/tasks.md` T002, T017, T088 to T091 are unticked, and `implementation-notes.md` line 5 says "Status: partial". The branch is not a finished build: the full `npm test` was red (23 files failed in the one full run, per `implementation-notes.md` "Full `npm test`") and T018/T019 (scoring on the real hub run) depend on T087 output. Fix: finish T088 to T091, run the full `npm test` once as WVR-E2E-01 requires, and tick the tasks only when it passes.
- `tests/unit/f009-pack.test.ts` (2 tests: "two builds give byte-identical change records…", "each committed file is byte for byte what the generator builds") fail. **Observed**: they fail when run alone. Cause per `implementation-notes.md`: committed `tests/scenarios/f009/*.yaml` carry review `GEN-009-R12` while `sys-001-changes.json` says `GEN-009-R13`. Raising the pack to 2.17.0 and the new review record caused this. Fix: regenerate the scenario files from the approved R13 record (T088). Do not weaken the test.
- `tests/integration/record-ai-suggestion-class.test.ts` fails (**Observed**). The new RS-24 rule (`mocks/record-store/ai-suggestion-log-rule.ts`) now refuses the plain `createRecord("ai-suggestion", …)` that this F-005 test uses. F-020 made this change on purpose, so the test must be updated to the log writer's token and listed for F-005's owner (T089). Until it is, a security-test file is red.
- `tests/security/capture-injection.test.ts`, "sim_dat_07 no capture screen writes text into the page as HTML" fails with `EISDIR` (**Observed**). Line 73 does `readdirSync("apps/web/src/features/capture")` and `readFileSync` on every entry. F-020 added the folder `apps/web/src/features/capture/ai/`, so the test now reads a directory. The implementer filed this as "not caused by F-020"; it is. It also means the XSS guard has **not** been run over the new F-020 components (`ProposalPanel.tsx`, `ValueDecision.tsx`, `SentimentField.tsx`, `DraftCommitmentCallout.tsx`), which render AI-written text. Fix: make the test walk subfolders recursively, then confirm it passes over `ai/`.
- Count short against FR-037: `implementation-notes.md` ("T011 to T019", CONFLICT for a person) says 3 of the 15 injection traps sit in documents, so the key holds **12 trap cases**, not 15 (`data-model.md` 10.2 and FR-037 item 4 say 15 in the capture items). SYN v1.3 section 9.6 says 15 traps. The test (`tests/unit/ai-capture-pack.test.ts`) was written to assert `injectionTraps - trapsInDocument`, so it passes with 12. Per the pr-gate rule, a requirement ticked with output short of the specified count is blocking even when tests pass. This is also a decision a person must make (move the 3 traps off documents, or accept 12 and amend FR-037). Fix: person decides; then either change the generator or record the decision and change the spec text.

## Worth fixing
- `tests/security/mock-boundary.test.ts` T-13 (dependency-cruiser) fails (**Observed**): import cycle `data/synthetic/ai-capture-cases.ts` and `ai-capture-seed.ts` (T090). It is a lint-class rule from the constitution's dependency rule, and `npm run lint` does not catch it. Move the shared type to a third file. Rule RD-: keep modules acyclic.
- Other reds listed by the implementer and not re-run by me: `design-words`, `access-mock-parity`, `interaction-timeline`, `commitment-timeline-kind`, `interaction-request-id`, `access-started-backend`, `assistant-ring-fence-probe` (3 tests, canary items of 2.17.0 refused by `mocks/ring-fence-probe/probe.ts`), `assistant-offline`. The implementer's own serial re-run summary was "lost" (`implementation-notes.md`), so none is confirmed load-only. T089 must re-run each alone and record the result.
- `data/synthetic/reconciliation/local-required-values.json` row `PL-TRAPS-EMAIL-OR-DOCUMENT` was widened to allow `meeting`, and the row is marked `baseline`. A person should confirm, since it changes a baseline-sourced row. It is not in the human-owned list, so it is not a protected-file breach.
- `mocks/assistant/server.ts` gained test seams `overrideCaptureReply` and `receivedCaptureRequests`. The implementer asked a person to confirm; they should be recorded in `mock-specification-update.md` (the notes say that file was not changed).
- Six tracked files under `test-results/` are deleted in the working tree by Playwright runs. Run `git restore test-results` before commit (T091) so the pull request does not delete them.
- Many changes are uncommitted in the working tree on top of the "wip" commits, and the notes say one task per commit is expected "when the workflow commits after approval". The pull request needs the "How to read this change" note; the one in `implementation-notes.md` is good and should be copied into it, but it describes tasks not yet done (T002, T017).
- `data-model.md` 2.1 arithmetic error (F1 in the notes: 8,267 characters against an 8,000 limit) is handled by testing the reachable worst case of about 7,700. That leaves only about 300 characters of headroom on `srih_aiproposal.confirming`. Worth a plan correction by the owner. Not blocking.
- Security scan: no command is defined in AGENTS.md ("`<cmd>`"), so it was never run by the author or by me. The approver should run it.

## Checked and found sound
- `npm run type-check` and `npm run lint` pass (**Observed**).
- Passing when run alone (**Observed**): `capture-schema`, `ai-capture-scoring` (6 of 6; the real-flow test now passes), and F-009 tests other than the two above.
- Connector mode handling: `connectors/assistant/settings.ts` refuses `live` with an explicit path; no connector is set to live in the diff (**Inferred** from grep; I did not read every path).
- No protected file changed: `git diff 273aa887 HEAD` over `governance/baseline`, `governance/standards`, `AGENTS.md`, `CLAUDE.md`, `.claude`, `.github`, `policy` is empty. The `governance/` generation-log hash and the approvals for GEN-023 and GEN-009-R13 were written by a person (`a11acd7f`).
- Pack counts match the specification other than traps: 80 hard cases (20 per kind), 15 traps in the pack, 25 seed files, 40 canaries, 40 government people, 150 interactions (from the notes, backed by `reconcile` and `validate` runs; I did not regenerate).
- Server code for the proposal door is split into small files (`services/bff/src/capture/ai/`, 17 files, about 1,900 lines), with the identifiers and caps in one place and tested against `data-model.md`.

## Assumed defaults for the approver
| Item | Default taken |
|---|---|
| T001 `Idempotency-Key` added to both write doors | Added as F-006 defines it, not an exception in the convention test |
| T001 `sentiment` stays class `opinion` (DEC-F020-16 open) | Kept; test allows exactly that field |
| T015 hard-case placement and the three document traps | See blocking item 5 |
| T084 mover is U2 on `CAP-C35-4` | Accepted as a test choice |
| T008 "created by the same confirm" judged in the mock only | Real store check is T-SBX-03, run by the security lead |

Verdict: Not ready, 5 blocking.
