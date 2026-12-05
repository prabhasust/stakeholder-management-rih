# G5 pack — 019-assistant-connector-and-ai — prepared by agent for human review

**Blocked.** The implement run stopped under G01, before the mid-build stop after T022. Stop note: `governance/stops/2026-12-05-019-implement-gen-011-review.md`.
- This pack records the work so far, for review. It is **not** a request to pass G5: most tasks are not done.
- Every result below is **Observed** on 2026-12-05 unless labelled otherwise.

## 1. What you are reviewing

Done:
- **Tasks ticked:**
  - T001 to T006, from earlier runs.
  - **T007**: seed tests.
  - **T011**: generator extension with the 65-question set, FILTER-013, ACCESS-019 re-pointed and the `ai.enabled` row.
  - **T018**: connector tests.

Done in part (left unticked; the reason is in `implementation-notes.md` §7):
- **T012**: pack 2.6.0 and all 25 seeds re-derived. Full `npm test` waits on two human review records.
- **T016**: T-KEY-01 and T-KEY-02 pass. T-KEY-03 needs the started system and the BFF route.
- **T017**: `assistant-answer-key.json` with 68 entries.
- **T021**: the connector ask path. 21 of 22 tests pass; the last needs the mock from T013.

Not started (blocked by the stop):
- T008 to T010, T013 to T015, T019, T020, T022 and every later task.

## 2. Summary in five lines

1. The assistant seed holds 65 questions (50 permission pack, 1 six-week, 1 access plant, 8 other known, 5 write attempts). 60 of them have sources, and the build refuses any hidden field, marker or canary phrase in the seed.
2. The answer key gives each of the 68 seed items its expected result per test and per user. The results are worked out again from the seeds through `userMaySee`.
3. CON-11 asks one question per new conversation, as the signed-in user, and refuses a service identity and plain http. It runs the data-class filter before sending, reads the whole stream against the contract, and keeps only the message and the write refusal.
4. Raising the pack to 2.6.0 gave new generations GEN-011 (identity seed) and GEN-009-R2 (change records). Each needs a person's review before any mock starts.
5. Several of other features' files moved to 2.6.0 or now name F-019's additions. No F-019 CR names them, so they need their owners' acceptance (stop note item 2).

## 3. Trace coverage

`check_traceability.py --feature 019 --stage implement`: **TRACEABILITY FAILED** (Observed).
- Every requirement has a task, every task has trace ids, and no id is unknown.
- 34 requirement ids have no test yet. Their tests are in tasks blocked by the stop: T019, T020, T023 onwards, and T-KEY-03.
  - BI-013, BI-018, BI-019; BRU-002, BRU-006.
  - FS-ACC-06; FS-AIC-01 to -03, -05; FS-AIG-01 to -04, -06; FS-ASK-02 to -07; FS-BRF-04; FS-POS-06.
  - NFR-AI-02 to -04, -06, -10, -13; NFR-PERF-05; NFR-SEC-S03.
  - SIM-DAT-05, SYN-GEN-04, SYN-KEY-05.
- SYN-GEN-04 and SYN-KEY-05 are listed against T007, but the script found no test that names them. **Inferred**: `assistant-seed.test.ts` covers them in substance without naming the ids. To be closed at restart.

Report: `specs/019-assistant-connector-and-ai/traceability.md`.

## 4. Review results

No independent review in this run (no delegation).

## 5. Decisions still needed

1. **Review records**: `directory-review-GEN-011.yaml` (F-004) and `change-records-review-GEN-009-R2.yaml` (F-009). Owner: the synthetic-data owner.
2. **Edits outside F-019's folder**, listed in `implementation-notes.md` §5. Owners: F-005, F-006, F-009 and F-013. Accept them as a CR, or rule that DEC-F019-01 covers them.
3. The ASSUMPTIONs in `implementation-notes.md` §5, each the most restrictive reading. In particular:
   - The eight other known questions use ring-fenced items only, to meet T-PERM-04.
   - A data-class filter refusal gives `forbidden`.
   - A write refusal wins over any message.
4. A G10 restart decision at T013, with T008 to T010 first.

## 6. Changes in this run

- **New:**
  - `data/synthetic/assistant-answer-key.ts`
  - `data/synthetic/answer-key/assistant-answer-key.json`
  - `connectors/assistant/{conversation-client,reply-reader,vendor-errors,assistant-connector,index}.ts`
  - `tests/contract/assistant-answer-key.test.ts`
  - `tests/unit/assistant-connector.test.ts`
  - `tests/contract/assistant-reply-reader.test.ts`
  - The stop note.
- **Changed:**
  - `data/synthetic/{assistant-question-set,generate-pack}.ts`
  - Regenerated seeds and the generated pack.
  - Other features' tests and pins (§5 of the notes).
  - `tests/unit/assistant-seed.test.ts`: a type fix only.
  - `tasks.md`: three ticks only.
  - `implementation-notes.md`.
- **Plan documents updated:** none. No dependency added. Nothing committed.

## 7. Checks run in this session

| Check | Result |
|---|---|
| build (`npm run build`) | ✔ `foundation: all placeholders build-accepted` |
| type check (`npm run type-check`) | ✔ exit 0, after a type fix in two test helpers |
| lint (`npm run lint`) | ✔ exit 0 |
| test, full (`npm test`), run before T016 to T021 | ✘ 23 files and 41 tests failed, 5,050 passed. All but one start the system and are refused for GEN-011. The other is `served-contracts`, which T015 and T022 close. Not re-run after T016 to T021: those tasks add new test files only |
| test, feature suites | ✔ seed, key, routing and version: 70 passed. Connector: 21 of 22, the one left waits on T013 |
| scan (`npm test -- tests/security`) | ✘ 379 passed, 4 failed, all in `start-token` with the GEN-011 refusal. `gitleaks`: **not run** (not installed) |
| residency (`check_residency.py`) | ✔ passed (0 region problems, 12 unrecorded locations, warnings only) |
| graph scopes (`check_graph_scopes.py`) | ✔ passed (0 problems) |
| traceability | ✘ see §3 |

## 8. Agent self-check (`prompts/author-self-check.md`, implement list)

| Check | Result |
|---|---|
| Output size | 65 questions, 50 in the pack, 60 with sources; 68 key entries, counted with `jq` (Observed) and also by the tests |
| Behaviour implemented, not named | The connector asks, reads and maps; the filter refuses before any send |
| Tests failed first | Recorded in `implementation-notes.md` §3 |
| Exact contract match | Activities are checked against the vendor contract. The key test refuses undeclared properties |
| Unsafe paths refused | Service identity, plain http, live mode and a sandbox credential are each refused with an explicit error |
| `tasks.md` | Changed by ticks only (git diff, Observed) |
| Notes | "How to read this change" is present (§8 of the notes); plan documents updated: none |
| Checks pass | Build, lint and type check pass. Tests do not, for the blocked reason |

## 9. Recommendation (the agent's, not a decision)

Take option A of the stop note:
1. Review GEN-011 and GEN-009-R2.
2. Accept or refuse the edits outside F-019's folder.
3. Restart under G10 at T013.

Do not approve G5 now.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| specs/019-assistant-connector-and-ai/spec.md | approved at G2 | 8ab43460ad0d |
| specs/019-assistant-connector-and-ai/plan.md | approved at G3 | c208ad21735d |
| specs/019-assistant-connector-and-ai/tasks.md | approved at G4, three ticks added | 51b46bf123b5 |
| specs/019-assistant-connector-and-ai/implementation-notes.md | this run | e1966f103d3c |
| data/synthetic/config/pack.json | pack 2.6.0 | 5fab701ff6f2 |
