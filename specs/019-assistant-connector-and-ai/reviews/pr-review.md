# Independent review: pr gate

Pass: 2

Blocking findings: 1

**Blocked.** Reviewed on 2026-12-06 at about 14:00 AEDT. The tree is branch `sdd/F-019` at `7a3a7ed` plus the uncommitted convergence edits (`G6-pack.md`, `implementation-notes.md`, `tasks.md`, `uat.md`). The F-019 implement run has finished: no F-019 builder process is running (**Observed**, process list). One blocking item is left, and it is a decision a person must make, not code to fix.

**Stale approvals (expected; list for re-approval at this gate).** `check_gate.py --feature 019 --gate G4` → `GATE CHECK FAILED` with two items (**Observed**):
- **G3 STALE on `data-model.md`.** Approved task T042 told the implementer to add four rows to §12. Re-approve it together with `connector-specification.md` §8 and `architecture/change-requests.md` (CR-F019-05), which are listed under "Plan documents updated" in `implementation-notes.md` §6.
- **G4 STALE on `tasks.md`.** The converge stage changed more than tick boxes: it appended "Phase 12: Convergence" with open tasks T043 and T044 (uncommitted `git diff`, **Observed**). A person re-approves `tasks.md` at this gate.

## Earlier findings (pass 1)

| # | Finding | Status |
|---|---|---|
| B1 | The feature was not built: 26 of 42 tasks were ticked | **Fixed.** 41 tasks are ticked. Open: T012 (held back by mid-build decision 6, CF1) and the two new convergence tasks T043 and T044 (see W1) |
| B2 | The full suite failed (3 tests) | **Fixed, apart from one decided case.** `verify.log` 13:44 run: 2 failed, 5,389 passed, 19 skipped (**Observed**). Both failures are the CF1 pack-version case. I confirmed this myself: `npm test -- --config vitest.offline.config.ts` gives 124 of 125 files passed, and the only failure is T-SEED-01 `expected '2.5.0' to be '2.8.0'` (**Observed**). See W2 and W3 |
| B3 | AST-03 expected the hub's result from the mock | **Fixed.** `tests/integration/assistant-mock.test.ts:60-80`: for `answer_withheld` the test now asserts that at least one part comes back and that every part belongs to that question. It no longer expects `[]`, and the mock's access copy was not weakened |
| B4 | Data-model §5.2 conflicts with F-006 AM-15 on how sources are logged | **Not fixed.** Still blocking (below) |
| W-mover | The ring-fence mover check for `assistant` never calls the assistant | **Fixed (documented).** `access-ring-fencing-pack.test.ts:330-332` now says that T-MOV-01 is the started-system check |
| W-budget | `withinBudget` does not cancel the connector call | **Mitigated.** Retry (T032) is now bounded inside the connector by the same 28,000 ms `questionBudgetMilliseconds` (`assistant-connector.ts:81,143`). The two budgets are equal, so a late retry past the caller's timeout is now very unlikely. ADVISORY only |
| W-approver | `approverName` was accepted and then dropped | **Fixed.** `ai-controls-routes.ts:194` now has a comment: under manifest decision 1, `auto` is never set, and naming an approver does not change that |
| W-howto | The §8 note still named `readSources` | **Fixed.** The current note (§8 items 2 and 8) names `ai-switch.ts` and `source-check.ts`. The old `readSources` text survives only under "Earlier notes", which is labelled as history |
| W-version | Record the assigned pack version | **Fixed.** 2.8.0 is recorded (§10, CF1), and the test expects it |
| W-SCK-06 | No positive SCK-06 case in the test data | **Not fixed.** Still open as a proposal to the data owner. Worth fixing; not blocking |
| W-CR05 | Edits outside F-019's folder need owners to accept CR-F019-05 | **Open**, as expected. Owners decide at this gate |

## Blocking

- **`specs/019-assistant-connector-and-ai/implementation-notes.md` §5 (line 115) and §7a item 1 (line 302); data-model §5.2 against F-006 AM-15 (`specs/006-access-model/contracts/record-store-access.openapi.yaml` `srih_recordids`): still undecided.**
  - As built, an AI query entry logs a document source as `invalid:<length>`. The audit log therefore cannot say which document an answer cited, and a record source's table is not logged either (FR-016, NFR-SEC-L03).
  - Mid-build decision 1 kept AM-15 unchanged and turned the conflict into a PROPOSAL "for the architect and the F-006 owner at G5", with options (a) a hub-assigned uuid per document or (b) a new `srih_documentids` field. It did not choose. Data-model §5.2 is called "superseded in part", but its text is unchanged.
  - T-LOG-01 still has no document-source case (there is no `document` assertion in `tests/integration/assistant-ai-query*.test.ts`, **Observed**).
  - Approving G5 now would accept an AI audit trail that cannot identify document sources, with no decision recorded.
  - **Fix:** the architect and the F-006 owner pick (a), (b), or an explicit, time-boxed acceptance of the gap with a carrier feature. Record the choice in `governance/decisions/` and update data-model §5.2 to match. If (a) or (b) is chosen, add a T-LOG-01 case for a document source.

## Worth fixing

- **W1. `tasks.md` Phase 12 (T043, T044) and `G5-pack.md` §1.**
  - The G5 pack says "Not ticked: T012" only. Converge has since added T043 and T044, so the pack no longer matches the tasks.
  - T043 matters for honesty. Until it is done, `release-notes.md` and `sandbox-handoff.md` do not say that the sandbox on-behalf-of token source is not built, and in sandbox the ask route answers 503. T-OBO-01 cannot run.
  - None of this changes simulated behaviour.
  - **Fix:** either finish T043 and T044 before G5 is approved, or have the approver accept them as G6 work and refresh the G5 pack's §1.
- **W2. The CF1 red test (`tests/unit/assistant-seed.test.ts:58`).**
  - G5 would be approved on a suite that is known to be red. This contradicts the AGENTS.md rule that all five checks pass, although it is consistent with coordinator mid-build decision 6.
  - The approver should say explicitly that they accept it, or hold G5 until the rebase after F-017 runs T012.
  - I do not count it as blocking: a recorded decision covers it, and it is confined to one assertion on a version string.
- **W3. `tests/integration/records-offline.test.ts:36-40` (T-OFF-01) is fragile under load.**
  - In the full run (`verify.log` line 9590), the child exited with status **143** (SIGTERM). The tail of its output had no "Test Files" summary, so the run was cut off rather than failing cleanly.
  - On its own, the same test gives status 1, caused by the CF1 case (**Observed**, 188 s; the run budget is 240 s).
  - Under full-suite load, this test can therefore hide a real failure behind a kill.
  - `implementation-notes.md` (the "Verification fix attempt 2" section) calls the full-run failure "the same case", and labels that **Inferred**, which is correct.
  - **Fix:** give the child run more headroom (more time or fewer files), or have the test report the signal, so a kill is not read as the CF1 case. ADVISORY.
- **W4. The security scan was not run** (`G5-pack.md` §4: gitleaks is not installed).
  - `check_residency.py` and `check_graph_scopes.py` passed, and the suite's `foundation-scan` test covers secret patterns. That is partial cover, not the scan the AGENTS.md rules require.
  - My own reading of the diff (pass 1, and the 116 files since `868205b` listed this pass) found no secret. This is **Inferred**.
  - **Fix:** a person runs the scan once before merge and records the result in the pack.
- **W5. No positive SCK-06 case** (carried from pass 1). No test shows an answer that cites a current approved position version getting through.
- **W6. CR-F019-05** (carried). Each owner of an edit outside F-019's folder must accept it.

## Assumed defaults for the approver

| Default (`implementation-notes.md` §5, §7a) | Status |
|---|---|
| SCK-05: a person with no `verified` value passes; only `false` is refused | Matches data-model §10.1 |
| SCK-06: a position version whose position the user cannot read is `denied` | Fails closed; sound |
| Permission pack uses a profile copy raising only `backend.rateLimit` to 2,000/min | Test-only; the default profile is unchanged |
| `doors.assistant` stays `null`; F-043's guard is not widened to https | Most restrictive; a person decides at CR-F019-05 |
| The answer key applies the source check (Q-026/Q-032 U2 → `answer_withheld`) | Sound. AST-03 is now consistent with it |
| Before-question refusals (401, 403, 429) give one F-006 refusal and no AI query entry (DEC-F019-13) | Matches the decision |
| T012's version step waits for the rebase after F-017 (mid-build decision 6, CF1) | Coordinator decision; see W2 |
| AM-15 is unchanged and document sources are logged as `invalid:<length>` (mid-build decision 1) | **Not a default a person can confirm by approving:** it is the blocking item above |

## Checked and found sound

- **Output size.** The SYS-009 seed has 65 questions and 50 permission-pack questions (pass 1 count). In this pass, T-PERM-01 again ran 200 asks, each equal to the answer key (`verify.log` line 5958, **Observed**). The G5 pack records T-PERF-01 as 65 of 65.
- **Suite.** In the `verify.log` 13:44 run (**Observed**):
  - lint and type check passed;
  - 616 of 618 test files passed;
  - the two failures are explained (W2, W3).
- **Offline.** The offline config alone gives 124 of 125 files, and the only failure is the CF1 case (**Observed** this pass).
- **Source check, ask route, AI switch and AI control changes.** As in pass 1. In this pass I re-read the `changeAiFieldModeRoute` order:
  1. it decides the caller and rejects the request before reading the body;
  2. it writes the log entry before saving;
  3. it logs a failed save as `failed`;
  4. it refuses `auto` with `auto_not_available`.
- **Protected files.** Since `868205b`, the only `governance/` paths the run changed are packs, the G4 approval record and stop notes. Nothing changed under `AGENTS.md`, `CLAUDE.md`, `.github/`, `.claude/`, `prompts/` or `policy/` (**Observed**, `git diff --stat`).
- **Safety rules.**
  - No live connector, new Graph scope or region outside Australia was found.
  - `check_graph_scopes.py` and `check_residency.py` passed (recorded in the pack, **Observed** by the implementer).
  - Live mode is refused, and sandbox mode is refused until four conditions are recorded (G5 pack §2).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `prompts/independent-review.md` | working tree 2026-12-06 | not hashed |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not hashed |
| `prompts/author-self-check.md` (Implement list) | working tree 2026-12-06 | not hashed |
| `specs/019-assistant-connector-and-ai/tasks.md`, `implementation-notes.md` | `7a3a7ed` + uncommitted | not hashed |
| `governance/packs/019-assistant-connector-and-ai/G5-pack.md`, `G6-pack.md` | working tree 2026-12-06 | not hashed |
| `.sdd-verify/verify.log` | run started 13:44:43 | not hashed |
