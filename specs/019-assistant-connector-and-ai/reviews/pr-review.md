# Independent review: pr gate

Pass: 6

Blocking findings: 1

This pass checks the work against pass 5 and `review/pr-feedback-4.md`. I could not run tests, python checks or gitleaks in this session: the shell refuses test runs without approval (non-interactive). Everything below is **Observed** by reading git state and files, or marked **Inferred**.

**What changed since pass 5 (Observed).** Nothing in the code or the notes. `git log` still ends at `58dc364`. The working tree differs from it only by this review, the new `review/pr-feedback-4.md`, an unchanged-in-meaning rewrite of `implementation-notes.md` (no new text beyond §13, which pass 5 already read), and `test-results/register-duplicate-timing.json` (new timings from a test run, no meaning change). Feedback 4 asked for a diagnosis and fix of the two wrapper failures; no run of that work is in the tree yet.

**Stale approvals (expected; for re-approval at this gate).** As pass 5: G3 STALE on `data-model.md`, `plan.md`, `quickstart.md`, `research.md` and `contracts/assistant-copilot-studio.openapi.yaml` (port 3447 and the §5.2 items; listed in `review/impact.md`); G4 STALE on `tasks.md` (T012 tick only). I did not re-run the gate check this pass; **Inferred** unchanged because no governed file changed.

## Earlier findings (pass 5)

| # | Finding | Status |
|---|---|---|
| B1 | Suite not green: `access-offline` and `records-offline` wrappers fail, cause unexplained | **Not fixed.** Feedback 4 narrows it (see Blocking). The bicep timeouts are now shown to be load (`tests/infra` 10 files, 71 tests pass, per the coordinator) and are closed |
| W1 | Source of "308 reached" is a guess | Not fixed, minor. Feedback 4 accepts the diagnosis |
| W2 | Only three captured replies | Not fixed, minor; the fixed test carries the proof once green |
| W3 | G5 pack stale | **Not fixed.** The pack must be refreshed after the wrapper fix |
| W4 | §13 uncommitted | **Not fixed.** `implementation-notes.md` is still modified, not committed |

## Blocking

- **`tests/integration/access-offline.test.ts` and `tests/integration/records-offline.test.ts` (the wrappers), with `implementation-notes.md` §13 "Checks".** Both wrappers fail on this branch and pass on the base branch (F-017 closed with them green), so something F-019 added makes the wrapped child run end badly or never end. Per feedback 4 (Observed by the coordinator), `access-offline` "grant" ends with status 143 after 168 s, well inside its 420 s limit, and `records-offline` "passes" hits ETIMEDOUT at 600 s. The inner suites pass when run directly (68 files, 780 tests), so the offline evidence for the access rules and the ring fence is not proven in the form the wrapper defines. Approving now would accept a failing required check with no known cause. The "machine load" explanation in §13 is withdrawn by feedback 4 and by the 168 s timing. §13 still says "look like time limits on a loaded machine" and is now wrong. **Fix:** do feedback 4 decisions 1 to 4: run each child exactly as the wrapper does, with output saved to a file. Find what stays alive (a server or port from `tests/helpers/started-system.ts` or `assistant-mock-harness.ts` not closed, a hanging file, a signal sent to the child). Fix the cause test-first. Do not raise a limit, skip a suite, drop a file from an offline config or loosen an assertion. Rewrite §13 "Open" with the Observed cause and fix. Then re-run both wrappers alone, the full `npm test`, build, lint, type-check, residency and graph scopes, all passing, and commit.

## Worth fixing

- **W1. §13 "Open" paragraph contradicts feedback 4.** Replace it with the Observed result when B1 is fixed.
- **W2. G5 pack is stale.** Refresh it with §12, §13 and the wrapper result; say that no product code changed in the ring-fence round.
- **W3. §13 is uncommitted.** Commit it with the fix.
- **W4. "308 reached" provenance.** Record the report file name and timestamp, or clear `.sim-output/probe-reports/` and re-run the one test.
- Carried unchanged: `data-model.md` §5.2 readability; uuid v5 decision record; T-OBO-01 / UAT-19 / UAT-20; CR-F019-05; F-014 pack-items test loosened for the FILTER-013 marker (a person should confirm).

## Assumed defaults for the approver

| Default | Status |
|---|---|
| Assistant mock at `127.0.0.1:3447` | Needed by the clash with F-017's mocks; confirm at G5 |
| Pack 2.8.0 after F-014 2.6.0 and F-017 2.7.0 | Matches `pack.json` and the version tests |
| Six-week question names only active, not-unverified, ACT Government attendees | Generator change forced by F-014's register cases |
| `doors.assistant` stays `null`; `withoutAssistantToken` test-only; document ids are uuid v5 | Unchanged |

## Checked and found sound

- **The ring-fence fix is in the test, not the control** (pass 5, unchanged): `access-probe-register.test.ts` adds only the `--assistant-door` plan and assertions; the probe and `classifyAssistantReply` are unchanged and a run without a plan stays `incomplete` (fail closed).
- **No loosening so far.** I found no raised limit, skipped suite or dropped file in the working tree; the only changed non-spec file is the timing JSON, which is generated output.
- **Protected files:** no change to `AGENTS.md`, `CLAUDE.md`, `.github/`, `.claude/`, `prompts/` or `policy/` seen in the working-tree diff.
- **Safety rules:** no live connector, new Graph scope, non-Australian region, secret or real data in this round's changes.
- **Gates before this one:** G2, G3, G4 records present; only the expected stale items.
- **Review records** for GEN-014 and GEN-009-R4 are present, committed by a person.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `prompts/independent-review.md` | working tree 2026-12-06 | not hashed |
| `governance/prompts/reviews/E06-code-review.prompt.md` | 2.4.0 | not hashed |
| `specs/019-assistant-connector-and-ai/review/pr-feedback-4.md` | untracked, 2026-12-06 | not hashed |
| `specs/019-assistant-connector-and-ai/implementation-notes.md` §13 | working tree | not hashed |
