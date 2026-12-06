# Independent review: pr gate

Pass: 1

Blocking findings: 4

**Blocked.** Reviewed on 2026-12-06 at about 13:00 AEDT, against branch `sdd/F-019` at `f448e6c` plus the uncommitted working tree. The implement run (`claude -p /speckit-implement Feature F-019`, started 12:37) was **still running in this worktree** while this review was made, so parts of the code below may have changed since. The build diff was read from the commit where tasks were approved (`868205b`). The G4 check passed (**Observed**: `check_gate.py --feature 019 --gate G4` → GATE CHECK PASSED, waiver WVR-001); I relied on that record for G2 to G4. No G3 or G4 staleness was reported.

## Blocking

- **`specs/019-assistant-connector-and-ai/tasks.md`, Phases 6 to 12; `governance/packs/019-assistant-connector-and-ai/G5-pack.md` §1 and its first line: the feature is not built yet.** 26 of 42 tasks are ticked. T012, T028 to T039, T041 and T042 are open (**Observed**). The G5 pack says so itself: "This is not a request to pass G5". Requirements with no finished code or test behind them:
  - **FR-010, FR-018, FR-019 (AI switch and field modes).** T029's files (`ai-switch.ts`, `ai-enabled-fields.ts`, `ai-controls-routes.ts`) and T028's tests are untracked and unticked.
  - **FR-008, FR-009, FR-013 (retry, back-off, Retry-After, circuit breaker, per-user limit).** T032 is not built. Every `askQuestion` line in `.sdd-verify/verify.log` shows `"retryCount":0`.
  - **FR-011, FR-014, FR-015, FR-017 (mode boundary, processing location, TLS 1.2, data-class boundary).** T033 and T034 are not done.
  - **NFR-001 to NFR-004.** T035 and T036 have not run, so there is no security-scan, residency or graph-scope result for this code.
  - **Sandbox hand-off, run book, rollback and release notes.** T037 and T038 are not done.
  - **Final run and the finished "How to read this change" note.** T039 is not done.
  - **Carried-requirement test and the four unlisted `CON11_*` settings.** T041 and T042 are not done.

  Approving now would pass G5 on code that does not meet FR-008 to FR-011 and FR-013 to FR-019. **Fix:** let the running implement finish every open task and produce a G5 pack marked Ready for review, then run this review again on a tree that is no longer changing.

- **`.sdd-verify/verify.log` (run started 12:48:17), test summary: the full suite fails.** 3 tests failed, 5,263 passed, 19 skipped (**Observed**; `verify.exit` = 1). This breaks the Rules requirement in `AGENTS.md` that all checks pass before a task is done. The failures:
  1. `tests/system/door-inventory.test.ts:124`: the five AI control operations (`readAiSwitch`, `changeAiSwitch`, `listAiFieldModes`, `readAiFieldMode`, `changeAiFieldMode`) answer `404 no route on a declared path`. The working tree's `server.ts` now routes them, but no passing run proves it.
  2. `tests/unit/assistant-seed.test.ts:55`: expects pack version `2.6.0` but reads `2.5.0`. This is the known Decision CF1 case; see the next finding.
  3. `tests/integration/assistant-mock.test.ts:67`: Q-026 for U2. See the AST-03 finding below.

  **Fix:** a full `npm run lint`, `type-check`, `build` and `npm test` that exits 0, run on the finished tree and recorded in `implementation-notes.md`.

- **`tests/integration/assistant-mock.test.ts:60-70` (AST-03): the test expects the hub's result from the mock.** The mock test reads `expectedFor(questionId, "T-PERM-01", user)`. Since the 12:40 key change (implementation-notes §3, row "T016 (key rule)"), that value is the result after the hub's source check, so Q-026 and Q-032 for U2 are now `answer_withheld`. The mock does not run the source check. It correctly gives U2 the part about draft `PACK-PVR-003`, because U2 may see that source. The test then expects `[]` and fails.
  - **This is not a ring-fence leak.** T-PERM-01 through the backend passes, with 200 asks equal to the key (`verify.log` line 2071). The defect is in the test.
  - **It still matters.** As written, AST-03 is red, and making it pass by changing the mock would weaken the mock's access copy.

  **Fix:** have AST-03 assert the parts the user may see by access alone (the key's result before the source check, or a separate `mockParts` field in the key). Keep the source-check outcome for T-PERM-01 only. Then check Q-032 the same way.

- **`specs/019-assistant-connector-and-ai/implementation-notes.md` §5 (lines 106 to 108) and §7a item 1: a conflict between approved texts is unresolved.** It affects what the audit log records.
  - Data-model §5.2 names the AI query entry's sources one way.
  - F-006's AM-15 (`record-store-access.openapi.yaml` `srih_recordids`) accepts only a uuid or `invalid:<length>`.
  - As built, a document source is logged as `invalid:<length>`, so the access log cannot say which document an answer cited, and a record source's table is not logged. T-LOG-01 checks only the uuid form.

  The implementer correctly did not loosen AM-15, but a person has to choose. Approving the gate as it stands would accept an AI audit trail that cannot identify document sources (FR-016, NFR-SEC-L03). **Fix:** the architect, with the F-006 owner, decides either to change data-model §5.2 or to raise a CR against AM-15. Record the decision, and add a T-LOG-01 case for a document source.

## Worth fixing

- **Pack version (Decision CF1 item 3, `implementation-notes.md` §10).** F-019's version is "assigned at merge" by the coordinator. Until then `assistant-seed.test.ts:55` is red by design. Record the assigned version, and the test's new expected value, before G5 is approved, so the gate is not passed on a known red test.
- **`tests/security/access-ring-fencing-pack.test.ts:332-335`.** The `assistant` mover check is `MOVER_CHECKS.read(mover)`, which never calls the assistant. It would still pass if the assistant leaked an old-scope record to a mover. Coverage depends entirely on T-MOV-01 (`tests/integration/assistant-mover.test.ts`). Either call the ask route here or say in the surface list's `checkedBy` that T-MOV-01 is the real check. **ADVISORY.**
- **`services/bff/src/assistant/ask-route.ts:81-89` (`withinBudget`).** When the 28,000 ms budget runs out, the route replies `timeout` and logs it, but the connector call is not cancelled. Once T032 adds retries, a second attempt could still go to the assistant after the caller has been told `timeout`. Pass an abort signal into `askQuestion`, or make the connector's own budget the only one. **ADVISORY** until T032 lands.
- **`services/bff/src/assistant/ai-controls-routes.ts:192-193` (T029 work in progress).** `approverName` is accepted and validated, then dropped. `approvedBy` is always the caller's object id. If the contract means `approverName` only for `auto`, which is always refused, say so in a comment. Otherwise the field is accepted and silently ignored (RD rule on no unused inputs).
- **`implementation-notes.md` §8 ("How to read this change").** It still describes `readSources` in `ask-route.ts`. That code is now `checkSources` in `source-check.ts`, and the note does not mention the AI switch read. T039 is due to rewrite it; make sure it matches the final diff (E06 check 7).
- **Test data never exercises a positive SCK-06 case.** No seeded position names a current approved version (implementation-notes §5, the "answer key applies the source check" ASSUMPTION). Every position-version source in the pack is therefore withheld, and no started-system test shows an answer citing a current position version getting through. Take up the implementer's PROPOSAL to the data owner, or add one integration case.
- **Edits outside F-019's folder (CR-F019-05; seed-routing 60→65, test-plants 12→13, access-plants, framework-pack-items, record-validation-reference).** I read each diff. They are additive and name F-019's addition, and nothing was loosened. Each owner must still accept CR-F019-05.

## Assumed defaults for the approver

| Default (`implementation-notes.md` §5) | Status |
|---|---|
| SCK-05: a person with no `verified` value passes; only `false` is refused | Matches data-model §10.1 ("where the field is set") |
| SCK-06: a position version whose position the user cannot read is `denied`, not unapproved | Fails closed; sound |
| Permission pack runs with a profile copy raising only `backend.rateLimit` to 2,000/min | Test-only; the default profile is unchanged |
| `doors.assistant` stays `null`; F-043's guard is not widened to https | Most restrictive; a person decides at CR-F019-05 |
| Answer key applies the source check (Q-026/Q-032 U2 → `answer_withheld`) | Sound for the hub, but caused the AST-03 defect above |
| Before-question refusals (401, 403, 429) give one F-006 refusal naming no one, and no AI query entry (DEC-F019-13) | Matches the decision |

## Checked and found sound

- **Output size.** The SYS-009 seed holds 65 distinct questions and 50 permission-pack questions (**Observed**, counted in `data/synthetic/seeds/sys-009.json`). This matches data-model §7 and CR-F019-03. T-PERM-01 ran 200 asks (50 × U1 to U4), each equal to the key (**Observed**, `verify.log` line 2071).
- **Source check, `services/bff/src/assistant/source-check.ts` (T026).**
  - Every distinct citation is read as the user through F-006 `readOne` or F-007's documents gateway, and there is no early exit.
  - If any source is `denied`, the result is `denied`, ahead of `unapproved` (SCK-07).
  - Not found and hidden give the same result (PF1).
  - A missing documents gateway gives `denied` (fails closed).
  - Masked titles fall back to the table's plain name.
  - Archived, unconfirmed and unverified sources, and position versions that are not current, are `unapproved`, as FR-004 requires.
- **Ask route, `ask-route.ts`.**
  - The AI switch is read as the user once, before anything is sent, and not again after the reply (spec edge case).
  - A missing token or store gives `ai_unavailable` or `unavailable` and sends nothing.
  - Exactly one AI query entry is written on each path past sign-in, and the reply is withheld (503) if the entry cannot be written.
  - No question or answer text is logged.
  - An answer with no citation is `no_sources_found` (`answer-view.ts:44`).
- **AI switch, `ai-switch.ts`.** Only the JSON boolean `true` is on. A missing row, a duplicated row or a value that is not a boolean is off, and the diagnostic line carries no payload.
- **AI control changes, `ai-controls-routes.ts` (work in progress).**
  - The caller is decided before the body is read.
  - The settings-change entry is written before the save, and a failed save is logged as `failed`.
  - `auto` is refused with 422, as manifest decision 1 requires.
- **Ring-fence probe change.** The report names users by their place in the plan instead of their hub id, and the test checks that no user id appears in the report file.
- **Protected files.** Since `868205b` the build changed nothing under `AGENTS.md`, `CLAUDE.md`, `.github/`, `.claude/`, `prompts/`, `policy/` or the human-owned `governance/` folders. The only `governance/` paths in the diff are the G4 approval record and run stop notes.
- **Safety rules.** I found no secret, real data, region outside Australia, live connector or new Graph scope in the diff. This is **Inferred** from reading the code: T036's scans have not run.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `prompts/independent-review.md` | working tree 2026-12-06 | not hashed |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not hashed |
| `prompts/author-self-check.md` (Implement list) | working tree 2026-12-06 | not hashed |
| `specs/019-assistant-connector-and-ai/tasks.md`, `spec.md`, `data-model.md`, `implementation-notes.md` | working tree, `sdd/F-019` at `f448e6c` + uncommitted | not hashed |
| `.sdd-verify/verify.log` | run started 12:48:17 | not hashed |
