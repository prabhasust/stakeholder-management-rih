# G5 pack — 019-assistant-connector-and-ai — prepared by agent for human review

**Needs input.** The run stopped at the **planned mid-build review after T022** (TF1 item 9; tasks.md "STOP: mid-build review"). This is not a request to pass G5: Phase 6 onwards (T023 to T039, T041, T042) is not started. The coordinator's written go-ahead, recorded in `implementation-notes.md` with its date, starts Phase 6.
- Every result is **Observed** on 2026-12-06 unless labelled otherwise.

## 1. What you are reviewing

**Ticked in this run:**
- **Phase 3, the assistant mock:**
  - T008 to T010: tests through `startSystem()`.
  - T013, T014: the mock, its rules AST-01 to AST-11, faults and description.
  - T015: started as the part `assistant-mock`.
  - T021: the connector's last case.
- **Phase 4, the answer key:** T016 (T-KEY-01 to T-KEY-03) and T017.
- **Phase 5, asking through the backend:**
  - T019, T020: the ask and AI-query-entry tests.
  - T022: the backend route `POST /api/v1/assistant/questions`.
- **T040:** CR-F019-05 filed for every edit outside F-019's folder.

**Not ticked:**
- **T012:** see §7. The full suite still has failures, including the CF1 version case, which fails by design.
- Everything from T023 onwards, except T040.

## 2. Summary in five lines

1. A test-only Copilot Studio mock (SYS-009) runs on loopback HTTPS. It trusts only the identity mock's run keys for the assistant's audience, and answers each question only from what the asking user may see (AST-03).
2. The backend asks CON-11 as the signed-in user with the request id, within 28,000 ms. It decides `no_sources_found` itself, and reads every cited source as the user for its title and level.
3. Each question passing sign-in gives exactly one `ai.query` event and one `ai-query` access-log entry, holding no question or answer text. Refusals before a question (401, 403, 429) give one F-006 refusal entry and no AI query entry.
4. Answers equal the answer key for every case tested: the known question, the traps, the write attempts and injection. The 65 questions answer within 30 s: 65 of 65, slowest 558 ms (simulated timing only).
5. One conflict between approved texts is left for a person (§5 item 1). The edits outside F-019's folder are listed in CR-F019-05 for each owner to accept.

## 3. Trace coverage

`check_traceability.py --feature 019 --stage implement`: **TRACEABILITY FAILED**, as expected at the mid-build stop.
- Every requirement has a task, every task has trace ids, and no id is unknown.
- 21 ids have no test yet. Every one belongs to a task after the stop:
  - T023: BRU-006, FS-ACC-06, FS-POS-06, NFR-AI-04.
  - T024: BI-013.
  - T028: BI-018, FS-AIC-01, FS-AIG-01, FS-AIG-02, FS-AIG-06.
  - T033: BI-019.
  - T036: NFR-SEC-S03.
  - T037 / T041: FS-AIC-02, FS-AIC-03, FS-AIC-05, FS-ASK-05, FS-ASK-07, FS-BRF-04, NFR-AI-02, NFR-AI-03, NFR-AI-10.

## 4. Review results

No independent review in this run (no delegation). The coordinator's mid-build review is the next step.

## 5. Decisions needed at the mid-build review

1. **Open conflict (A4 rule 4; not settled by the agent):** how sources are named in the AI query entry.
   - Data-model §5.2 says `<table>:<id>` and `document:<driveId>:<itemId>`.
   - F-006's `record-store-access.openapi.yaml` 1.1.0 and its writer (AM-15) keep only uuid ids.
   - Built: AM-15 is left unchanged; record ids are stored as uuids and document ids become `invalid:<length>`.
   - Owner: the architect with the F-006 owner. `implementation-notes.md` §5.
2. **CR-F019-05**: each owner accepts or refuses their rows (F-003, F-006, F-007, F-009, F-013, F-043, F-048). New in this run:
   - the documents mock's opt-in `tokensForHubUsers` (F-007);
   - the ask route in `server.ts`, with DEC-F019-13's refusal entries;
   - the started-system wiring;
   - the F-043 ready-line test naming `assistant-mock`.
3. **ASSUMPTIONs of T022** (`implementation-notes.md` §5):
   - the title rule and the record and document link shapes (DEC-F019-09 working values);
   - the event's level rule;
   - fail-closed withholding until T026;
   - connector-failure mapping done now;
   - the T-NOC-01 "memory snapshot" difference.
4. **`door-inventory` fails until T029.**
   - The served-contracts guard requires `assistant-bff.openapi.yaml` to be listed, and it is a hub door, so T022 serves it (CR-F019-05 i2).
   - Its five AI control operations answer 404 until T029 builds them.
   - The agent did not build T029 early.
5. **The go-ahead for Phase 6**, written with its date in `implementation-notes.md`.

## 6. Changes in this run

- **New:**
  - `mocks/assistant/*`: `server`, `rules`, `answers`, `faults`, `description`, `tokens`, `SPEC.md`.
  - `services/bff/src/assistant/{ask-route,answer-view,ai-query-entry}.ts`.
  - `scripts/simulated-assistant-services.ts`.
  - Tests:
    - `tests/integration/assistant-{mock,start,ask,performance,ai-query-entry}.test.ts`;
    - `tests/security/assistant-{mock-security,answer-key-isolation}.test.ts`;
    - `tests/unit/assistant-mock-description.test.ts`;
    - `tests/helpers/assistant-{mock-harness,key,ask}.ts`.
- **Changed:**
  - `services/bff/src/server.ts` and `start-backend.ts`;
  - `scripts/local-system/{system-definition,start-system,served-contracts}.ts`;
  - `mocks/document-store/server.ts`;
  - `tests/helpers/started-system.ts` and `tests/integration/local-start-simulation.test.ts`;
  - trace-id comments in four F-019 test files;
  - `tasks.md`: ticks only;
  - `implementation-notes.md`.
- **Plan documents updated:** `architecture/change-requests.md` (CR-F019-05). No dependency added. Nothing committed.

## 7. Checks run in this session

| Check | Result |
|---|---|
| build (`npm run build`) | ✔ `foundation: all placeholders build-accepted` |
| type check (`npm run type-check`) | ✔ exit 0 |
| lint (`npm run lint`) | ✔ exit 0 |
| test, feature suites | ✔ T019/T020 24 passed; performance, mock, start, security, description and served-contracts: 39 passed; answer key: 17 passed |
| test, full (`npm test`) | ✘ 7 of 602 files failed (`implementation-notes.md` §7, "Full suite"). Expected at this stop: the CF1 version case (by design) and `door-inventory` (until T029). Two bicep load time-outs, as at T002. Fixed and passing alone: `local-start-simulation` and `foundation-scan` (a test literal renamed `test-only-…`). Load: `records-offline` passes alone (175 s). Not run again as a full suite after the fixes |
| scan | `gitleaks` **not run** (not installed) |
| residency (`check_residency.py`) | ✔ passed (0 region problems; 12 unrecorded locations, warnings only) |
| graph scopes (`check_graph_scopes.py`) | ✔ passed (0 problems) |
| gate (`check_gate.py --feature 019 --gate G4`) | ✔ passed (waiver WVR-001 in force) |
| traceability | ✘ see §3 (later tasks only) |

## 8. Agent self-check (`prompts/author-self-check.md`, implement list)

| Check | Result |
|---|---|
| Output size | 65 questions asked once each (T-PERF-01). Five write attempts and every trap question are counted by the tests |
| Behaviour implemented, not named | The route asks, reads every source as the user, writes the entry and replies. Refusal entries are written, not just named |
| Tests failed first | T019 and T020 failed at 12:07 (`implementation-notes.md` §3). T-PERF-01 is **Inferred** (same route). T-KEY-03 passed at once, with the reason given |
| Exact contract match | Replies are validated against `AssistantAnswer`, undeclared properties refused (T-ASK-01, T-ASK-02) |
| Unsafe paths refused | No assistant services or no outbox: 503 with nothing sent. No user token: `ai_unavailable` with no call. A service identity is refused by CON-11 |
| `tasks.md` | Changed by ticks only |
| Notes | "How to read this change" is updated (§8 of the notes); plan document updated: CR-F019-05 |
| Checks pass | Build, lint and type check pass. Full tests: see §7 |

## 9. Recommendation (the agent's, not a decision)

1. Decide §5 item 1.
2. Have the owners accept CR-F019-05.
3. Note §5 item 4.
4. Give the written go-ahead for Phase 6.

Do not approve G5 now: the feature is half built.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| specs/019-assistant-connector-and-ai/spec.md | approved at G2 | 8ab43460ad0d |
| specs/019-assistant-connector-and-ai/plan.md | approved at G3 | c208ad21735d |
| specs/019-assistant-connector-and-ai/data-model.md | approved at G3 | see G3 pack |
| specs/019-assistant-connector-and-ai/tasks.md | approved at G4, ticks added | not recomputed in this run |
| specs/019-assistant-connector-and-ai/implementation-notes.md | this run | not recomputed in this run |
