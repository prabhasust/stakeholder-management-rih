# Independent review: pr gate

Pass: 7

Blocking findings: 1

Gate state: I did not run the G5 check (the gate under review). Expected for the person to re-approve: G3 STALE for `plan.md`, `quickstart.md`, `contracts/briefing-bff.openapi.yaml`, `data-model.md` (and the F-048 schema and data model under CR-F048-CAL); G4 STALE because `tasks.md` changed (T040 comma only). I re-ran one test file myself (the guard, Observed below). Build, lint, type check, scan and the nine sweeps I did not re-run (**not run**); those results are the author's (Observed by them, Inferred by me).

## Earlier findings (pass 6)
| Finding | Status |
|---|---|
| Blocking 1: five sweeps do not pass alone | **Fixed on the author's evidence.** Volume rows now load only for volume runs (`briefingVolumeItemsOf`, `tests/support/briefing-volume.ts`, `tests/integration/briefing-volume.test.ts`); all nine sweeps pass alone, longest 682.61 s, no limit raised (implementation-notes round 6; also in the G5 pack, line 21). Not re-run by me. |
| Blocking 2: `page` allowance in the guard | **Half fixed.** The `withoutPage` allowance is removed and the self-tests are added. But the guard now fails on the real key: see Blocking 1. |
| Blocking 3: risk key `counts`/`total` dropped, `record-cursor` edit | **Fixed.** Totals are compared again as earlier total plus the F-030 risks the key lists (`tests/support/f030-risk-key.ts`); `record-cursor.test.ts` is no longer in the diff. |
| Worth fixing 1: `test-results/` modified | **Not fixed**, Worth fixing 1. |
| Worth fixing 2, 3, 4, 5, 6 | Fixed or acceptable: data notes §13 added; volume figures re-counted with commands; residency and graph-scopes run and passed (notes, follow-up); bundle-size file run alone; type check shown ✘ with its reason; T001, T036, T040 stay unticked with a reason. |

## Blocking
- `tests/contract/earlier-keys-only-gain-briefing-ids.test.ts:105` against `data/synthetic/answer-key/framework-answer-key.json`: the guard fails (Observed: 35 pass, 1 fail). `/lists[1]/users[0..3]/visible[...]/page` changes for earlier rows (20 shown, for rows 22-25, 47-50, 72-75, 97-100). Ruling 2 of feedback 6 (DEC-F031-PACK-01) says no earlier row may move and that the author must change F-030's overdue commitments (owner, scope or due date) so they sort behind every earlier row. The author moved `c2`, `c3`, `c6` but left `c1`, `c4`, `c5` overdue (due before T, for FS-COM-03 and Story 1 step 5), so they sort among earlier commitments and push earlier rows to the next page. The author stopped and left it to the coordinator, but the ruling already decided this, and the person cannot approve G5 with a failing contract test. Fix, in one of these ways: (a) find a data change that keeps `c1`, `c4`, `c5` overdue and still sorts them behind every earlier row in each list key (for example a different list-sort field such as status or title, if the list sorts by that before the due date; check the `LIST-commitments` sort rule); or (b) get the owner of DEC-F031-PACK-01 to accept in writing either a changed `page` field or a smaller FS-COM-03 scenario that needs no overdue commitment; until then the guard must pass. Do not widen the guard without that written decision.

## Worth fixing
1. `test-results/interaction-store-calls.json` and `test-results/register-duplicate-timing.json` are still modified (Observed, `git status`; 64 insertions, 60 deletions). The notes say "`git status test-results` empty", which is wrong. Feedback 6 worth-fixing 1 asked for `git checkout HEAD -- test-results/`. These are rewritten by running the earlier tests; restore them before commit.
2. The G5 pack is inconsistent. Its top block (lines 7-25) is round 6, but lines 35-74 still carry the round 5 block ("Blocked on Ruling 4", five sweeps failing, residency "not run", OI-F030-SWEEP-VOLUME open). Line 25 says residency and graph-scopes "not run" while line 8 says ✔. The A6 `STATUS`, `CHECKS` and `NEXT HUMAN ACTION` appear twice with different content. A reader cannot tell which is current. Fix: remove the stale round 5 block (or label it history) and make line 25 match line 8.
3. The pack's `scan` is "not run" (gitleaks). Say so plainly in the status as `not run`, and have the coordinator's gate suite run it. Same for Spectral, full `npm test` and the browser smoke set (not run this round, no web code changed: acceptable under WVR-E2E-01 only if the coordinator runs them once at this gate).
4. The nine sweep times are in the G5 pack as a sentence, not a table with the command per sweep. Feedback 6 ruling 1 asked for each command, result and time. All have the same command shape, so this is a presentation gap only.
5. The plan documents the volume change touches (`plan.md` line 92 and volume text, `test-strategy.md` T-SEAL-03 (a)) are listed but not edited. The owner must reword them or accept the listing. Not a code defect.
6. Carried, not blocking: the `not-a-list` markers, OI-F030-AI-WORDS, DEC-F030-19 caps. Shared files changed for other owners are accepted at merge.
7. I did not recount the generated volume output myself (**not run**); I read the author's counts (400/200/200/800 from `config/briefing-plan.json`, 130 F-030 items in the shared pack) and the passing count test (14 tests).

## Checked and found sound
- The guard has no page allowance, no truncation allowance, named count and seed-hash paths only, anchored ids, and self-tests for a pushed row and a changed page with a changed id.
- Volume rows are out of the shared pack; the volume test proves the per-requester ring-fence from the answer key and fails on a count of 0; no time limit was raised.
- The defect the author found on the way (`retired` stored as `discarded`, position types and statuses per the record-store contract) is a correct fix against an approved contract.
- CR-F048-CAL: schema allows a positive offset for `kind: "meeting"` only, tested both ways.
- No file under `.github/`, `AGENTS.md`, `CLAUDE.md` or `governance/` other than the G5 pack is in the diff; fixtures hold synthetic data and I saw no credential-like value.
- Residency and graph-scope checks pass (author's run, Inferred by me).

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
| Volume rows only in volume runs | on, by DEC-F030-COORD-SWEEP |
| Role-lens markers | `not-a-list` / `no-six-type-records` with reasons, owner to confirm |
