# Independent review: pr gate

Pass: 5

Blocking findings: 4

Gate state: I did not run the G5 check (it is the gate under review). Expected for the person to re-approve: G3 STALE for `quickstart.md`, `contracts/briefing-bff.openapi.yaml`, `docs/architecture/architecture.md` and F-017's `outlook-calendar-graph.openapi.yaml`; G4 STALE because `tasks.md` changed by more than ticks. Nothing is committed; I reviewed the working tree against the last commit. In this pass I read the diff and the notes and did not re-run tests, build, lint, type check or scan (**not run**).

## Earlier findings (pass 4 and feedback 4)
| Finding | Status |
|---|---|
| Pass 4 Blocking 1: `local-pack.test.ts` red (`BRF-CAL-01` to `-04`, +3 to +5 days vs F-048 maximum 0) | **Not fixed.** Left red on purpose per feedback 4 ruling 3; the owner has not decided (OI-F030-LOCAL-PACK). Still blocking, see Blocking 4. |
| Feedback 4 ruling 1: remove `briefingRows` switch | **Fixed.** Option, `briefing-rows.ts`, the env switch and the file-name default are gone from `server.ts`, `system-definition.ts`, `start-local.ts`, `started-system.ts`, `register-store-harness.ts` (Observed in the diff). |
| Ruling 1: DEC-F031-PACK-01 keys and guard | **Partly fixed.** Keys regenerated, guard added with 28 base copies. Guard has weaknesses, see Blocking 2. |
| Ruling 2: every security sweep passes with F-030's records, each run alone | **Not fixed**, see Blocking 1. |
| Ruling 4: restore `test-results/` and `replies.json` | **Not fixed**, see Worth fixing 1. |
| Ruling 5: run each file alone, then together | **Not fixed**: five named files never ran; none ran together (notes). |
| Pass 4 worth fixing 2 (`role-lens-call-budget` 13 vs 10; `sim_mck_05`) | Coordinator reports `role-lens-call-budget` fails on the base too; `record-store-interactions` passes alone. Not F-030's. Closed. |

## Blocking
- `specs/030-one-click-briefing-pack/implementation-notes.md` "PR feedback round 4" and `governance/packs/030-one-click-briefing-pack/G5-pack.md:1-5`: ruling 2 asks for security sweeps to pass with F-030's records present. Per the author's own notes: `access-canary-sweep` timed out (600 s), `reports-export-ring-fence` did not finish in 500 s, `risk-ring-fence` `fs_acc_03` fails (5 s timeout), and `access-probe-accountability`, `reports-ring-fence` and `reports-live-recheck` have no result. Seven of the nine sweeps required therefore have no passing evidence. The checks that prove no briefing record leaks through an earlier door are exactly the ones without results. Nothing may be called ready on "no leak seen". Fix: run each of the nine alone with enough time and record pass or fail. If the slowness comes from F-030's volume rows (the notes infer about 25 s per user over 44 users), reduce the volume or have the owner set the limits. Do not skip the sweeps and do not weaken a test.
- `data/synthetic/generate-pack.ts` is slower, and earlier tests time out: the fix-failures notes record `framework-answer-key` `fr_040` and `fr_041` at 5 s, which the notes attribute to F-030's larger build. These are earlier features' tests that passed on the base and now fail because of this branch. Fix: bring F-030's volume back to a size that keeps earlier tests inside their limits, or get a written owner decision to raise a named limit. Unaccepted red earlier tests block a merge.
- `tests/contract/earlier-keys-only-gain-briefing-ids.test.ts:57-63` (the `pageIsFull` allowance) and `:35-37`: DEC-F031-PACK-01 says no earlier record is removed. The guard lets earlier rows drop off the end of any list whenever the list keeps its length. The author flags this as their own allowance. It also accepts any changed number (`:34`) and any `sha256` change (`:36`). So an earlier answer could change to a different value and the guard would still pass. In addition, `BRIEFING_ID` (`:12-14`) matches any briefing user's id inside any text, so an added element that merely mentions one passes. The guard is the control that proves earlier keys moved only as ruled. Fix: remove the truncation allowance, or have the owner approve it in writing for named lists (the 25-row board column). Restrict allowed number changes to named count fields. Add a guard self-test for each of: truncated list, changed number outside a count field, and an element that only mentions a briefing user.
- `tests/contract/local-pack.test.ts:18` / `data/synthetic/briefing-items.ts:86-90`: the earlier-feature contract test is red and the owner's decision (option a, b or c in `implementation-notes.md` round 3) is still open. This is a person's decision; the branch cannot go green until it is made. Fix: owner decides; the schema (F-048) or dates follow.

## Worth fixing
1. `test-results/interaction-store-calls.json` (40 lines) and `test-results/register-duplicate-timing.json` (84 lines) are modified in the working tree (Observed, `git status` at the start of this review). The notes say "show no change in `git status`", which is wrong. Fix: `git checkout HEAD -- test-results/` before commit, and correct the note. `tests/fixtures/briefing-web/replies.json` is no longer modified, so that part is fixed.
2. F-030 changed its own volume data (`briefing-layout.ts:243-247`, `:290`: commitments due 600+ days out, risks rated 1x1, owner role links) so that earlier boards and registers list earlier rows first. That keeps earlier tests green, but it shapes the volume data to sort last instead of showing that the earlier ordering is unaffected. Confirm the volume still satisfies the spec's volume figures (FR-030 counts not re-counted by me this pass).
3. The G5 pack opens with "Blocked" and the notes say ruling 2 is not met; the pack's check line is not in the A6 block form. Rewrite it with the A6 status block once the runs exist; build, lint, type check and scan are "not run" this round.
4. Shared files changed for other owners (record-store mock, `started-system.ts`, `register-store-harness.ts`, `generate-pack.ts`) go back toward the base this round, which is good; owners still accept at merge. `check_residency.py` (12 unrecorded locations) and the bundle margin from pass 4 were not re-examined.
5. Carried, not blocking: `generateBriefing` / `exportBriefing` `not-a-list` markers for the person to confirm; tests first for the AI suites; OI-F030-AI-WORDS; DEC-F030-19 caps; `tasks.md` T040 stray comma.

## Checked and found sound
- The removal of the `briefingRows` switch is complete: no remaining references in the diff, and the earlier tests are no longer given a pack without F-030's records. No earlier test file was edited (diff touches only helpers and support).
- No file under `governance/` other than the G5 pack, nothing under `.github/`, `AGENTS.md` or `CLAUDE.md` is in the diff.
- The guard's own self-test covers removed, edited, reordered and added-without-id elements.
- Fixtures hold synthetic data; no credential-like value seen in the changed files.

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
| Briefing rows in every run | on, as in the pack (feedback 4 ruling 1) |
| Role-lens markers | `not-a-list` / `no-six-type-records` with reasons, owner to confirm |
| Guard allowance for a capped list losing earlier rows | author's own; owner to accept or refuse (see Blocking 3) |
