# G5 pack — 019-assistant-connector-and-ai — prepared by agent for human review

**Ready for review.** Every task is built except **T012**, which stays open by mid-build decision 6 (CF1: the pack version is set at the rebase after F-017 merges). One test fails by design because of that: the CF1 version case. Everything is in simulated mode only.

Every result below is **Observed** on 2026-12-06 unless it is labelled otherwise. This pack replaces the mid-build pack written after T022.

## 1. What you are reviewing

**Ticked:** T001 to T011, T013 to T042.

**Ticked since the mid-build stop:**

| Tasks | What they did |
|---|---|
| T023 to T027 | The source check and the permission pack: the mover case and the ring-fence probe's assistant door |
| T028, T029 | The AI switch and the field modes |
| T030 to T032 | Faults, retry, Retry-After, the breaker and the per-user request limit |
| T033, T034 | The factory, the data-class filter, TLS, outside-send and the connector specification |
| T035 | The start part of T-START-01, the offline run and the numbers |
| T036 | Security and residency: every threat row is mapped, in `implementation-notes.md` §7b |
| T037, T041 | The sandbox hand-off and the carried requirements |
| T038 | The run book and release notes |
| T039 | The final run, and the "How to read this change" note |
| T042 | The four `CON11_*` settings |

**Not ticked:** **T012.** Mid-build decision 6: the seeds stay at 2.5.0 on this branch, and 2.8.0 is set at the rebase.

## 2. Summary in five lines

1. A signed-in user asks the hub's assistant (`POST /api/v1/assistant/questions`). CON-11 asks SYS-009 as that user, and every cited source is checked as the user before anything is shown. One failing source withholds the whole answer.
2. Each question writes one AI query entry and one `ai.query` event, neither holding any question or answer text. Nothing is cached.
3. The hub administrator controls the AI switch and the field modes (`off` or `suggest`; `auto` is refused). Each change is logged with hashes of the old and new values.
4. CON-11 handles failures as follows:
   - It retries once, in a new conversation, and only for time-outs and 429, 502, 503 and 504.
   - It respects Retry-After.
   - It has a breaker that opens after 5 failures for 30 s, and a per-user request limit.
   - Live mode is refused, and sandbox mode is refused until a person records four conditions.
5. The 65 seed questions match the answer key for U1 to U4 (200 asks, T-PERM-01). In simulated timing, 65 of 65 answer within 30 s, the slowest in 293 ms.

## 3. Trace coverage

`check_traceability.py --feature 019` at `--stage implement` and at `--stage converge` both give **TRACEABILITY PASSED**:
- no requirement without a task;
- no task without trace ids;
- no unknown id;
- no requirement without a test.

## 4. Checks run in this session

| Check | Result |
|---|---|
| build | ✔ `foundation: all placeholders build-accepted` |
| lint | ✔ exit 0 |
| type check | ✔ exit 0 |
| test (`npm test`) | ✘ 615 of 618 files passed. See the three failures below this table |
| offline (`--config vitest.offline.config.ts`) | ✘ 124 of 125 files passed. The one failure is the CF1 case |
| generate, validate, reconcile | ✔ All three pass, and no data file changes |
| probe (`npm run probe`, no options) | `result=incomplete`: document doors pass; record doors and the assistant door are `not-tested` because no plan was given (F-043's existing behaviour). The assistant door through a started system passes in T-RFP-01 |
| `start:local` | ✔ Every part is ready, `assistant-mock` on `https://127.0.0.1:3445` among them, in 1.42 s |
| scan | **not run**: gitleaks is not installed |
| residency | ✔ Passed: 0 region problems; 12 unrecorded locations, which are warnings |
| graph scopes | ✔ Passed: 0 problems |
| gate (`check_gate.py --gate G4`) | ✘ **G3 STALE** only for `data-model.md`, which T042 told me to change. Under the AGENTS.md rule for stale approvals, a person re-approves it here |

**The three failing test files:**
1. `assistant-seed`, T-SEED-01: the CF1 version case. It fails by design.
2. `records-offline`, T-OFF-01: the same CF1 case fails inside its child run, which runs the `assistant-*` files since CR-F019-05 k3.
3. `records-mock-orderby-search`: the `sys-006` seed was missing because I ran `npm run generate` while the suite was running. It passes when run alone.

## 5. Decisions for the reviewer

1. **Re-approve the plan documents** changed by the tasks:
   - `data-model.md` §12, four rows (T042);
   - `connector-specification.md` §8, the Settings table;
   - `architecture/change-requests.md`: CR-F019-05, row g2 extended, and new rows k1 to k3.
2. **Accept the coordinator's mid-build decisions 1 to 8** (`implementation-notes.md` §7a). The coordinator took them under DLG-001; they need a person's re-approval:
   - the §5.2 source naming against F-006 AM-15, with PROPOSAL (a) or (b);
   - the T-NOC-01 difference;
   - the interim links;
   - the owners' acceptance of CR-F019-05;
   - T012 at the rebase;
   - the `doors.assistant` PROPOSAL for F-043.
3. **Spec wording** (`implementation-notes.md` §4): an empty or too-long question reads `bad_request`, naming `question`. This waits for the product owner.
4. **The ASSUMPTIONs in `implementation-notes.md` §5,** among them:
   - the request limit counts once per question;
   - the breaker counts only failures of the assistant itself, not the hub's own refusals;
   - the attempt time limit covers the whole attempt;
   - the mock logs a slow call even when the caller has given up;
   - the mock serves the scenario engine's SYS-009 run;
   - the test-only start option `assistantHarness`;
   - four differences between the code and architecture §10.
5. **Quickstart differences** (`implementation-notes.md` §8): three steps differ.
   - Step 1: the pack version (CF1).
   - Step 10: a scenario fault does not reach the backend's run.
   - Step 13: the assistant door needs `--assistant-door <plan>`.
6. **Person checks before G6** (`sandbox-handoff.md`): T-OBO-01, T-SBX-00, T-SBX-01 and T-WRT-03, plus Spectral and the permission register PROPOSAL.

## 6. Changes in this run

- **New:**
  - `tests/unit/assistant-{retry,factory,connector-spec}.test.ts`, `tests/unit/f019-carried-requirements.test.ts`;
  - `tests/integration/assistant-{faults,data-class,outside-send}.test.ts`;
  - `tests/security/assistant-{tls,token-audience}.test.ts`;
  - `tests/fixtures/f019/sys-009-fault.yaml`;
  - `connectors/assistant/SPEC.md`;
  - in the feature folder: `sandbox-handoff.md`, `run-book.md`, `release-notes.md`.
- **Changed:**
  - `connectors/assistant/{assistant-connector,vendor-errors,index}.ts`;
  - `mocks/assistant/server.ts`;
  - `scripts/simulated-assistant-services.ts`;
  - `scripts/local-system/{start-system,system-definition}.ts` (k1);
  - `tests/helpers/{started-system,assistant-ask}.ts`;
  - `tests/integration/assistant-{mock,start,ai-controls}.test.ts`;
  - `vitest.offline.config.ts` (k3);
  - `data-model.md` §12, `connector-specification.md` §8 and `change-requests.md`;
  - `tasks.md`: ticks only;
  - `implementation-notes.md`.
- No dependency added. Nothing committed, pushed or deployed.

## 7. Agent self-check (`prompts/author-self-check.md`, implement list)

| Check | Result |
|---|---|
| Output size | 65 questions, 200 permission asks, 14 `CON11_*` settings, and 4 users, each counted by a test |
| Behaviour implemented | Retry, breaker, request limit and Retry-After act on the reply the caller receives (T-FLT-01 to T-FLT-11 through the started system) |
| Tests failed first | `implementation-notes.md` §3. Each case that passed at once is listed with its reason |
| Contract match | Replies are validated against the BFF contract, and undeclared properties are refused |
| Unsafe paths refused | Live mode is refused; sandbox is refused without its conditions; a service identity is refused; an http address or TLS below 1.2 is refused; a forbidden field is refused before any call |
| `tasks.md` | Changed by ticks only (`git diff` checked) |
| Notes | "How to read this change" in §8; plan documents updated listed in §6 |
| Checks pass | Build, lint and type check pass. Tests pass apart from the CF1 case (§4) |

## 8. Recommendation (the agent's view, not a decision)

Review §5 items 1 to 4, and then decide G5. The CF1 version case stays red until the rebase; at the rebase, T012 and `npm test` must pass.

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/spec.md` | approved at G2 | 8ab43460ad0d |
| `specs/019-assistant-connector-and-ai/plan.md` | approved at G3 | c208ad21735d |
| `specs/019-assistant-connector-and-ai/data-model.md` | G3, §12 extended by T042 | f8392521accb |
| `specs/019-assistant-connector-and-ai/tasks.md` | G4, ticks added | 313862be7aae |
| `specs/019-assistant-connector-and-ai/implementation-notes.md` | this run | 179234b2d806 |
| `specs/019-assistant-connector-and-ai/connector-specification.md` | G3, §8 extended by T042 | dd384d1f270a |
| `specs/019-assistant-connector-and-ai/architecture/change-requests.md` | this run | 752e831c1249 |
| `specs/019-assistant-connector-and-ai/sandbox-handoff.md` | this run | 23fba128e166 |
| `specs/019-assistant-connector-and-ai/run-book.md` | this run | 360f88e299d9 |
| `specs/019-assistant-connector-and-ai/release-notes.md` | this run | c510b6b2c5ba |
