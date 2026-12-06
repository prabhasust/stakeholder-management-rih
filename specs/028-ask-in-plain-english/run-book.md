# Run book: the Ask pane (F-028)

**Ready for review (G5).** For the person who starts, watches or rolls back the Ask pane. Simulated mode only: nothing here signs in to a tenant or sets anything live. Sources: `plan.md` "Cost, run and support impact", `data-model.md` §6, `contracts/ask-pane-ui.md`, `sandbox-handoff.md`. Facts marked **Observed** were seen in this implement run; the rest are **Source** (the named file).

## 1. Start the system and the pane

| Step | Command | What you see |
|---|---|---|
| Start every part | `npm run start:local` | Each part reports ready; the assistant mock is one of them. **Observed** through the shared start-up helper the browser tests use (`tests/e2e/global-setup.ts`), which started the same parts for each browser run in this session; the command itself was not run on its own: `not run` |
| Web app alone | `npm run dev:web` | The web app on `https://127.0.0.1:5173`. `not run` on its own (the browser tests start it through the same start-up) |
| Use the pane | Open `https://127.0.0.1:5173`, sign in as a seeded test user, select **Ask** in the header | The pane opens beside the page. In a Teams tab the address ends `?host=teams` and **Ask** is in the Teams bar. Under 768 px **Ask** is in the bottom bar |

Ports must be free: 3000 (mock control) and 5173 are fixed by the settings. **Observed:** a second run of the browser tests while another feature's run held 3000 stopped at once with `EADDRINUSE 127.0.0.1:3000`. Wait for the other run to end; do not stop another person's run.

## 2. Follow one question across the logs

Every question carries one request id: the pane sends it as `X-Request-Id`, and the reply's `requestId` is the same. Search each log for that id:

| Log | Where | Field |
|---|---|---|
| The pane | The reply's `requestId` (select the exchange; a person quotes it) | `requestId` |
| The backend (BFF) | The backend's standard output | `requestId` / `requestIdentifier` |
| The assistant connector | One payload-free line per call, `"source":"assistant-connector"` | `requestIdentifier` |
| The assistant mock | Its request log through mock control | request id |

**Observed:** the backend's output holds `{"source":"assistant-connector","target":"SYS-009","operation":"askQuestion","outcome":"success",...,"requestIdentifier":"<id>"}` for every question. No log holds question or answer text (T-MEM-01).

## 3. What each fixed message means and what to do

| Message | The person sees | Means | An operator does |
|---|---|---|---|
| `MSG-NO-SOURCES` | No sources found for this question. | The hub found nothing the person may see | Nothing; ask another way |
| `MSG-WITHHELD` | This answer could not be shown. | The hub withheld the answer (a source the person may not open) | Nothing for the person. When a source was denied, the hub raises its permission alert (F-019 data-model §1); the security team reads that |
| `MSG-WRITE-REFUSED` | The assistant cannot create or change records. | A change was asked for | Nothing |
| `MSG-DECLINED` | The assistant only answers questions about the hub's records and documents. | An off-topic or opinion question | Nothing |
| `MSG-AI-OFF` | AI is switched off. | The hub administrator switched AI off (section 4) | Switch it on when ready |
| `MSG-AI-UNAVAILABLE` | AI is not available right now. | The assistant is down | Check the assistant part; retry |
| `MSG-BUSY` | The assistant is busy. Try again in N seconds. | The assistant asked to slow down (429) | Wait N seconds (or a minute if none given) |
| `MSG-TIMED-OUT` | Your question took too long to answer. | The assistant took longer than the attempt limit (504) | Retry; check the assistant part |
| `MSG-BAD-DATA` | The hub could not read the assistant's reply. | The reply was not in the agreed form (502) | Report with the request id |
| `MSG-QUESTION-LENGTH`, `MSG-QUESTION-EMPTY`, `MSG-ONE-AT-A-TIME` | (the pane's own checks) | Nothing was sent | Nothing |
| `MSG-HUB-UNAVAILABLE` | The hub could not finish your question. | A hub dependency failed (503), or an outcome the pane does not know | Check the backend and record store; report with the request id |
| `MSG-SIGNED-OUT` | Your session has ended. | A 401; the question is not sent again | The person signs in again |
| `MSG-NOT-ALLOWED` | You do not have access to the assistant. | A 403 | The hub administrator checks the person's role |
| `MSG-NO-ANSWER` | The hub did not answer. | The network failed | Check the connection |

The full wording is `apps/web/src/features/ask/ask-messages.ts`. No message is ever shown with the AI label.

## 4. Switch AI off and on

As the hub administrator: `PUT /api/v1/ai/switch` with `{"enabled": false}` (on again: `true`). **Observed:** with it off, the pane shows `MSG-AI-OFF`, the assistant is not asked, and records, search and dashboards still work (`tests/e2e/ask-pane-faults.spec.ts`).

## 5. Change the suggested questions

- **Simulated mode:** the setting row `assistant.suggestedQuestions` comes from the generator (`data/synthetic/`); change it there, then `npm run generate`.
- **A client environment:** a person changes the setting table's row until F-034 builds the screen (DEC-F028-04). The pane reads it each time it opens, as the signed-in user; it is never kept after the pane closes.
- **One diagnostic:** `suggested_questions_unreadable` (one line, with the setting key and a fixed reason, no value). It means the row is missing or not valid; the pane then shows no suggestions and still lets the person type. **Observed:** seven unreadable cases each gave one such line (`tests/integration/ask-suggested-questions.test.ts`).

## 6. Load the assistant configuration in the sandbox

The file `assistant/hub-assistant.configuration.yaml` (version 1.0.0, with `CHANGELOG.md` and `README.md`) is **loaded by a person** into the real agent in the sandbox, from the Copilot Studio screens, following `sandbox-handoff.md` (T-HAND-01 to T-HAND-08). No code in this repository reads it at run time: a test (T-CONF-05) fails if a file under `apps/`, `services/`, `connectors/` or `mocks/` names the folder. Never script the load from this repository.

## 7. Roll back

Revert the F-028 merge commit, then `npm run generate` to rebuild the previous pack and its seeds. Pack, seeds, the suggested-questions route, the `declined` outcome, the mock rule, the configuration folder and the CR edits to F-019's contracts and code, the probe, the shell and the shared client go together: **no partial rollback**. No data migration, cloud resource, tenant or schema change. The shell's reserved `ask` places return.

## 8. Checks this run book was written from

| Check | Result (this run) |
|---|---|
| `npm run test:e2e -- ask-pane` | 41 passed |
| `npm run test:perf:ask` | 79 of 79 questions within 30,000 ms (median 75 ms, slowest 343 ms) |
| `npm test -- tests/integration/ask-offline.test.ts` | 2 passed (outbound network blocked) |

## Sources used

| Path | Version | Hash (first 12) |
|---|---|---|
| `specs/028-ask-in-plain-english/plan.md` | G3-approved (one path fix, T019) | `ab6ec0a6e65d` (approved version) |
| `apps/web/src/features/ask/ask-messages.ts` | as built | not hashed |
