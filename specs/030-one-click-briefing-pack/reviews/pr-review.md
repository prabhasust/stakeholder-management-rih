# Independent review: pr gate

Pass: 4

Blocking findings: 1

Gate state: I did not run the G5 check (it is the gate under review). Expected for the person to re-approve: G3 STALE for `quickstart.md`, `contracts/briefing-bff.openapi.yaml` (now also carries the `x-srih-role-lens` markers), `docs/architecture/architecture.md` and F-017's `outlook-calendar-graph.openapi.yaml`; G4 STALE because `tasks.md` changed by more than ticks. Nothing is committed: I reviewed the working tree against the last commit (the merge `cecaa8ad`).

## Earlier findings (pass 3 and feedback 3)
| Finding | Status |
|---|---|
| Ruling 1: earlier features unchanged | **Mostly fixed.** The briefing rows are left out of a started records mock unless asked (`briefingRows`, `mocks/record-store/server.ts`, `briefing-rows.ts`, `tests/helpers/started-system.ts`); no earlier test, answer key or budget edited. The reports seed and key are derived without them (`generate-pack.ts`). **Not fixed:** `local-pack.test.ts` (see Blocking 1). |
| Ruling 2: role lens | **Fixed.** Six `x-srih-role-lens` markers with reasons in the contract; notes list them for the owner. Notes say the four role-lens files pass (not re-run by me). |
| Ruling 3: reminder job | **Fixed by the same change** (notes: `commitment-served` passes). Not re-run by me. |
| Ruling 4: secret value | **Fixed.** `briefing-meetings.test.ts:29` uses `test-event-not-real`. gitleaks not run (notes). |
| Ruling 5: first load | **Fixed** per notes: 178,067 of 180,000 bytes. Not re-run by me. |
| Ruling 6: `test-results/` restored | **Not fixed**, and the notes say it is (see Worth fixing 1). Comment fixes in `briefing-history.test.ts` and `briefing-generate.test.ts`: **fixed**. T-AI-02 unit-only statement: in the pack per the notes. |
| Ruling 8: commits | Not made; listed for close-out, as ruled. |

## Blocking
- `tests/contract/local-pack.test.ts:18`: **Observed (my run):** fails with four `$.items[566x].dateOffsetDays: above 0` errors. The file passes on the base (notes; feedback 3), so F-030's four calendar events (`BRF-CAL-01` to `-04`, `data/synthetic/briefing-items.ts:86-90`, offset +3 to +5) break an earlier feature's contract test. The notes say the spec (FR-030, US2 scenario 3: "3 days after T") and F-048's schema (`dateOffsetDays` max 0) conflict, and that the author rightly did not choose (A4 rule 4). That leaves a person's decision undecided while the branch has a red earlier-feature test. Ruling 1 forbids moving earlier features' results. Fix: the owner picks option a (raise `dateOffsetDays` maximum in F-048's schema; the author recommends it), b or c from `implementation-notes.md` round 3, and the code and schema follow. Until then the gate suite cannot go green.

## Worth fixing
1. `test-results/interaction-store-calls.json` (40 lines) and `test-results/register-duplicate-timing.json` (84 lines) are still modified in the working tree (Observed: `git status`). The notes (ruling 6) say `test-results/` has no change. That claim is wrong. Likewise `tests/fixtures/briefing-web/replies.json` is modified (280 lines of run output; the notes ask a person to restore it). Fix: `git checkout HEAD -- test-results/ tests/fixtures/briefing-web/replies.json` before commit. Ruling 6 and 9: no run output committed.
2. `tests/system/role-lens-call-budget.test.ts:165`: **Observed:** confirmInteraction makes 13 store calls against a budget of 10. Not shown to be F-030's: it is not a briefing file, so the briefing rows should be off, and F-030 changed no service code. The notes say it was not compared with the base. The coordinator must run it on the base; do not raise the budget. Same for `record-store-interactions` (two 30 s timeouts, cause not found), which this round's `register-store-harness.ts` change touches.
3. `openapi.yaml` gained markers that claim `generateBriefing` and `exportBriefing` are `not-a-list` and that F-015's lens does not apply. The notes mark them "owner to confirm". Ruling 2 allows the marker only where the lens cannot apply. The person should confirm those two reasons at G5.
4. Tests first for the AI suites (mutation check instead of recorded failing runs), OI-F030-AI-WORDS (confirm, edit, remove replies cannot hold the AI words; a reload loses them) and DEC-F030-19 caps remain open for the owner by ruling. Not blocking.
5. Shared files changed by the run for other owners: record-store mock (`server.ts`, `briefing-rows.ts`), `tests/helpers/started-system.ts` (it turns the rows on by the path "briefing" in the test file name, which is a naming convention that is easy to break by a rename), `tests/support/register-store-harness.ts`, `generate-pack.ts`. Their owners accept them at merge.
6. Bundle margin is now 1,933 bytes (notes); `check_residency.py` still reports 12 unrecorded locations, not compared with the base.
7. `tasks.md` T040 stray comma (pass 3 item 9) not looked at again; cosmetic.

## Checked and found sound
- Observed (my run): `npx vitest run tests/contract/local-pack.test.ts tests/system/role-lens-call-budget.test.ts`: 12 of 14 tests pass; the two failures are the ones above. I did not re-run the rest, build, lint, type-check, the browser specs or the full suite this pass; the pass-3 run of the AI, meetings, Graph and bundle files stands for code that did not change.
- Diff size matches the notes: 18 modified files plus `mocks/record-store/briefing-rows.ts` and `pr-feedback-3.md`; no F-030 service code changed this round.
- `briefing-items.ts` change is a comment only. `briefing-meetings.test.ts` change is the test id only; the assertion (same 404 for another user's and a missing event) is unchanged.
- Human-owned files: nothing under `governance/` other than the G5 pack, nothing under `.github/`, `.gitleaks.toml`, `AGENTS.md` or `CLAUDE.md` is in the diff.
- No credential-like value in the changed test file lines; fixtures hold synthetic data only.

## Assumed defaults for the approver
| Item | Default taken |
|---|---|
| T008 seal cutting | one line at a time from the fullest section |
| T008 signature text | covers `"v1." + base64url(payload)` |
| T013 issue chooser | 50 newest, read over up to five pages |
| Log target for a meeting | first matched invitee; no matched invitee gives 503 on an AI action |
| FR-012 wording | attributed to the signed-in user, written after their create right is checked (CR-F030-FR012) |
| T023 export reads | not logged as reads; one export entry |
| DEC-F030-19 caps | interim caps kept, owner decision open |
| Briefing rows in started mocks | off unless the local system or a "briefing" test file asks (ruling 1) |
| Role-lens markers | `not-a-list` / `no-six-type-records` with reasons, owner to confirm |
