# Independent review: pr gate

Pass: 6

Blocking findings: 3

Gate state: I did not run the G5 check (it is the gate under review). Expected for the person to re-approve: G3 STALE for `plan.md`, `quickstart.md`, `contracts/briefing-bff.openapi.yaml` (and the F-048 schema and data model changed under CR-F048-CAL); G4 STALE because `tasks.md` changed (T040 comma only). Nothing is committed; I reviewed the working tree against the last commit by reading the diff, the guard and the round 5 notes. I did not re-run tests, build, lint, type check or scan (**not run**); the results below are the author's (Observed by them, Inferred by me).

## Earlier findings (pass 5)
| Finding | Status |
|---|---|
| Blocking 1: seven of nine security sweeps without passing evidence | **Not fixed.** Four now pass alone. Five fail on time limits when run alone: see Blocking 1. |
| Blocking 2: earlier tests time out (`framework-answer-key` `fr_040`/`fr_041`, `risk-ring-fence` `fs_acc_03`) | **Fixed for the named tests**, as reported: `fr_040`/`fr_041` pass alone (100 of 102 earlier, then "all pass"), `fs_acc_03` passes in 29 s. The same cause now shows in the five sweeps (Blocking 1). |
| Blocking 3: guard allowance, number and sha256 changes, id-in-text match | **Mostly fixed**: `pageIsFull` removed, numbers and sha256 limited to named paths (`COUNT_FIELDS`, `SEED_HASH_FIELDS`), ids anchored to the whole value or the element's own identity field, self-tests added. One new allowance is not what the owner ruled: see Blocking 2. |
| Blocking 4: `local-pack.test.ts` red | **Fixed.** Schema allows a positive offset for `kind: "meeting"` only (`local-pack.schema.json`, the `allOf` `else` keeps maximum 0 for other kinds); the test has a case that refuses a non-meeting item after T. Owner's DEC-F030-LOCAL-PACK applies. F-048's owner accepts at merge. |
| Worth fixing 1: `test-results/` modified | **Not fixed**, see Worth fixing 1. |
| Worth fixing 3: A6 status block in the G5 pack | Not re-read this pass; see Worth fixing 4. |

## Blocking
- `specs/030-one-click-briefing-pack/implementation-notes.md` "Ruling 4" table (lines about 238-252): ruling 4 of feedback 5 says all nine sweeps must pass alone. Five fail on time (`access-canary-sweep` 606 s vs 600 s; `access-probe-accountability` `nfr_rf_01` 620 s; `reports-ring-fence` 4 of 8 at 300 s, 1497 s total; `reports-live-recheck` 2 of 3; `reports-export-ring-fence` `V6-SEL-RES`). The notes say no leak was seen, but a timeout is no evidence that the ring-fence holds, and these are the checks that prove no briefing record leaks through an earlier door. The author measured the cause: 4/2/2 volume passes `access-canary-sweep` in 385 s, 400/200/200 does not. Feedback 5 ruling 3 says a sweep that does not finish alone is a volume problem to be fixed; the author stopped on it as OI-F030-SWEEP-VOLUME. Fix: a person decides the open item (the options in the notes are cut volume below T-SEAL-03, load volume rows only for briefing runs, or hide more by scope). Until then the branch has no passing evidence for five sweeps and must not be approved. Also record the result of each sweep in the G5 pack, as ruling 4 asked (the table is in the notes only).
- `tests/contract/earlier-keys-only-gain-briefing-ids.test.ts:63-85` (`withoutPage`, `FRAMEWORK_PAGE_SIZE`): the guard lets an earlier row's `page` number change when it equals the page of its new place. DEC-F031-PACK-01, as feedback 5 ruling 2 quotes it, allows a number to change only in a named count field, and ruling 2 says "no earlier record in the pack is changed". The author labels this `ASSUMPTION OI-F030-PAGE-FIELD (needs the coordinator)`. It is a deliberate widening of an owner rule, not an assumed default that restates it, so a person must decide it. The cause is F-030's overdue commitments sorting ahead of earlier rows. Fix: the owner accepts the `page` field in writing, or F-030 changes its records (the overdue commitments) so no earlier row moves. The self-test at `:151-160` should stay either way, and should also prove a changed `page` with a changed `id` fails.
- `tests/integration/relationship-pack.test.ts` and `tests/integration/activity-pack.test.ts` (diff): the earlier tests now leave the risk key's `counts` and `total` out of both sides of the comparison. Feedback 5 (c) asked only that these tests drop F-022's and F-030's rows. Leaving out counts and totals removes assertions an earlier feature made, and the notes say "no row filter can undo" F-030's effect on them. Same for `tests/system/record-cursor.test.ts:86`, an earlier test edited to add `simulated: true` (notes and feedback say this type error is on the base; it is not F-030's to change). Fix: keep the totals assertions by expecting the totals with F-030's risks added (a fixed, named count of F-030 risks), or have the owner approve the omission in writing; revert the `record-cursor` edit (or have its owner accept it at merge).

## Worth fixing
1. `test-results/interaction-store-calls.json` and `test-results/register-duplicate-timing.json` are still modified (Observed, `git status`; the first shows the person timeline at 10 calls against a base budget of 8, the organisation timeline at 11). The note at "Other checks" again says "no change in `git status`", which is wrong. Feedback 5 asked for `git checkout HEAD -- test-results/` and a corrected note. Fix both. Also the call budget move (`person` 8 to 10, `organisation` 14 to 11 in the file's `budget`) deserves the owner's eye: a call count that rose by 2 on an earlier feature's measurement.
2. `data/synthetic/briefing-layout.ts` and `briefing-items.ts` shaping (far due dates, 1x1 risks, "Zone" titles, owner links, `retail-facing` for 200 volume risks) is accepted by feedback 5 ruling 2 of worth fixing. The notes say it in one paragraph; also state it in the data notes file, as asked.
3. The FR-030 volume figures were re-counted in the notes (400 interactions, 200 commitments, 200 risks, 800 links, 4 meetings). I did not re-count the generated output this pass (**not run**). Fix: the next pass or the gate suite should count them from `data/synthetic/seeds/` and `config/briefing-plan.json`.
4. `check_residency.py` and `check_graph_scopes.py` are **not run** this round, and `npm run bundle-size` is "not run, the script does not exist". Feedback 5 asked for the residency run and the bundle margin. Fix: run them (the coordinator may need to approve `uv run`), and say which script gives the bundle margin or ask the owner.
5. Type check shows one error (`record-cursor.test.ts:89`, on the base too). It is not F-030's; the A6 status block must show type check ✘ with that reason, not ✔.
6. T001, T036 and T040 stay unticked with a reason (each needs the full suite). Acceptable; the coordinator's gate suite closes them.
7. Carried, not blocking: `not-a-list` markers (`generateBriefing`, `exportBriefing`), OI-F030-AI-WORDS, DEC-F030-19 caps. Shared files changed for other owners are accepted at merge.

## Checked and found sound
- The guard now has no truncation allowance; an element counts as F-030's only when the whole value, a key segment or its own identity field is an F-030 id; named count and seed-hash paths; self-tests for a dropped earlier row (also in a capped list), a changed earlier value, a reordered row, an added non-F-030 element (also one that only mentions an F-030 id) and a stray sha256 or number.
- Base copies of the earlier keys were re-cut from the merged base `33bc90b5`, so F-022's own changes no longer look like F-030 differences.
- CR-F048-CAL change is narrow and tested both ways (meeting after T accepted, other kind refused).
- Fixing positions to `position-statement` and `never-approved` matches F-022's contract on the base.
- No file under `.github/`, `AGENTS.md`, `CLAUDE.md` or `governance/` (other than the G5 pack) is in the diff; fixtures hold synthetic data and I saw no credential-like value.
- No earlier test limit was raised.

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
| Guard `page` allowance | author's own (OI-F030-PAGE-FIELD): see Blocking 2, this one is not assumed-and-safe |
