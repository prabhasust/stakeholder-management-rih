# Independent review: pr gate

Pass: 3

Blocking findings: 0

Gate state: I did not run the G5 check (it is the gate under review). Expected for the person to re-approve at this gate: G3 STALE for `quickstart.md`, `docs/architecture/architecture.md` and F-017's `outlook-calendar-graph.openapi.yaml` (plan documents the tasks told the implementer to update); G4 STALE because `tasks.md` changed by more than ticks (BLOCKED markers and the "AI lines are blocked" paragraph removed, owner ruling 1; T001, T036 and T040 carry "left unticked" notes). Nothing is committed: I reviewed the working tree against the last wip commit.

## Earlier findings (pass 2)
| Finding | Status |
|---|---|
| Open: DEC-F030-03 (T018 to T020 blocked) | **Fixed.** Owner option A is built: rows written by F-020's log writer after the user's create right is checked (`ai-line-door.ts`, `holdsCreateGrant`), attributed to the user, create-only (`ai-log-rows.ts`, `ai-suggestion-log-rule.ts` `createdBriefingRow`; `changedRow` refuses any update of a briefing row; the writer refuses a non-empty value). |
| Open: OI-F030-MEETING-BODY | **Fixed.** `withoutBody` read added to F-017's connector and mock; `meetings-door.ts` uses it on both calls; the constant-off switch and the test-only option are gone from `server.ts` and `start-backend.ts`. F-018's switch and the user's opt-in still gate every call. F-017's SPEC.md as-built section records CR-F017-BRIEF. |
| T036 tick | **Fixed.** Unticked, with the reason. |
| T034 / T039 labels | **Fixed.** Rows are labelled Observed or Inferred; the speed and offline tests were re-run (Observed in my run too, see below). |
| `test-results/` side effects | **Not fixed.** `test-results/interaction-store-calls.json` and `register-duplicate-timing.json` are still modified in the working tree (see Worth fixing 1). |
| Types commit and per-task commits | **Not fixed**, disclosed (pack section 3): no commits were made. |

## Blocking
None. Nothing in the diff builds the wrong thing or weakens a control.

## Worth fixing
1. `test-results/interaction-store-calls.json` (40 lines changed) and `test-results/register-duplicate-timing.json` (84 lines changed) are run output left modified. Ruling 9 said commit no run output. The pack says the seven deleted files were restored but does not mention these two. Fix: `git checkout HEAD -- test-results/` before the commit.
2. Tests first was not kept for the AI suites (pack section 3; notes). Ruling 3 asked for a recorded failing run for each of T018 to T020. N1 was checked by mutation instead. This is a repo rule (AGENTS.md "Tests first"), so the person should decide at G5 whether the mutation check is enough. I did not find the failing runs in `implementation-notes.md`.
3. T-AI-02 (a line citing one allowed and one hidden record is dropped whole, with a `denied` entry and the alert) is tested at unit level only (notes). T018 asks for a route test. The reason given (no integration test can make a candidate become denied) is plausible, but the alert path (SYS-011) is then not proven end to end. Say so in the pack as a gap, or plant the denial through the record store.
4. `tests/integration/briefing-history.test.ts:4` says the `assistant-down` and `log-rule` causes are in `briefing-history-causes.test.ts`. That file does not exist; the causes are covered in `briefing-ai-faults.test.ts` (T-AI-07, T-FLT-01). T018's file list names the missing file too. Fix: correct the comment and note the change.
5. Contract gap, as the pack says: the reply to confirm, edit, remove and review cannot hold the AI words, so the web hook puts back the words the page already has (`keep-ai-words.ts`; the fixed sentence `AI_WORDS_ON_YOUR_SCREEN`). `contracts/briefing-bff.openapi.yaml` is unchanged. The person should accept this or amend the contract. A reload loses the words; the notes treat that as accepted. Please confirm that was intended.
6. Failing files not shown to be unrelated: `local-pack.test.ts`, `record-store-interactions.test.ts` (two cases, 30 s timeout, fails also alone, cause not found), `activity-no-literals.test.ts`. None is an F-030 file, but `record-store-interactions` is near code this round changed (`mocks/record-store/store.ts`, `ai-suggestion-log-rule.ts`). "Unrelated" is Inferred; the coordinator's gate suite compares them with the base, as ruling 6 says. Do not accept until that comparison is read.
7. Bundle margin is 122 bytes of 180,000 (Observed by me). Any later change to first-load code breaks the guard. Shared first-load files are listed with their owners in the pack, as ruled; those owners must accept them at merge.
8. T034 timed only the seven record subjects; the meeting, review and export routes are not timed (disclosed). NFR-PERF-06 is [Proposed], so not blocking.
9. `tasks.md` T040 still reads "tick only the boxes whose checks ran, (status `partial` ...": the edit left a stray comma. Cosmetic.
10. `check_residency.py` reports 12 unrecorded locations (pack). Not a new region, but the person should know the count was not shown to be unchanged from the base.

## Checked and found sound
- Observed (my run): `npx vitest run briefing-ai briefing-meetings outlook-calendar-read bundle-size ai-lines pack-states`: 9 files, 97 tests pass. They include the new `nfr_prv_03` tests: every calendar request selects no body and no bodyPreview, and no body text reaches a reply, a log line or the access log. They also include `sc_009`: another user's event and a missing event both give the same 404. `bundle-size.test.ts` passes. Observed: `npm run type-check` passes. I did not re-run build, lint, the browser specs or the full suite.
- AI path (`ai-lines.ts`): one call with record ids only; N1 applied before the call and again on what the source check found; a line citing an N1-failing record is dropped before any entry, so no log holds that id; a denied source drops the whole line and writes the `denied` entry; log rows are written all or none, and a failed row write shows no AI line; failures of the log or the assistant give the records-only pack with the notice. Row ids are v5 uuids over pack, line, action and sequence, so a repeat writes no second row (a `conflict` counts as written). The row holds references only, with an empty `suggestedValue`.
- `ai-line-door.ts`: order is request shape, create right (refusal logged), seal, then log row, then rebuild. An Executive or Approver is refused before the seal is read. A confirm of an already confirmed line writes nothing. The 503 on a log failure leaves the seal as it was.
- Mock rule `createdBriefingRow` (RS-28a copy): target must exist, field fixed, value empty, no unknown column, scope and sensitivity copied from the target. A refusal raises the security event. The mock is labelled early warning only, and the real-store control is T-HAND-03.
- Meeting read: `withoutBody` is optional and off by default, so F-018 capture and every other caller are unchanged. The connector drops a body even if a server sends one. The mock sends none for the second `$select`, and `selectsAsked` lets the test prove what was asked. The Graph contract lists both `$select` values. No new Graph scope; `check_graph_scopes.py` and `check_residency.py` pass by the notes (not re-run by me).
- No credential-like values in the changed fixture (`replies.json`: no key, token, secret or password in the added lines).
- Human-owned files: nothing under `governance/` (other than the pack), `.github/`, `AGENTS.md` or `CLAUDE.md` is in the diff.

## Assumed defaults for the approver
| Item | Default taken |
|---|---|
| T008 seal cutting | one line at a time from the fullest section |
| T008 signature text | covers `"v1." + base64url(payload)` |
| T013 issue chooser | 50 newest, read over up to five pages |
| Log target for a meeting | the first matched invitee (`logTargetOfSeal`); a meeting with no matched invitee gives 503 on an AI action |
| FR-012 wording | read as "attributed to the signed-in user and written after their create right is checked" (CR-F030-FR012; spec text changes at the next spec revision) |
| T023 export reads | not logged as reads; one export entry |
| DEC-F030-19 caps | interim caps kept, owner decision still open |
