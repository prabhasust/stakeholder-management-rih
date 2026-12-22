# Assistant mock (SYS-009) — what it is and how to read it

The approved specification is `specs/019-assistant-connector-and-ai/mock-specification.md` (D15). This file points to it and says where each part lives. Where this mock and that specification differ, the mock is changed, not the specification; any difference is listed in `specs/019-assistant-connector-and-ai/implementation-notes.md`.

- **Test-only.** Never deployed; synthetic data only; product code never imports this folder (T-MCK-09).
- **Version** 1.3.0 (F-030 adds AST-14, the briefing lines, text in `specs/030-one-click-briefing-pack/contracts/assistant-briefing-lines-port.md` and `specs/019-assistant-connector-and-ai/mock-specification.md`; F-028 adds AST-12, the decline; F-020 adds AST-13, the capture proposal; the approved text of AST-13 is `specs/020-ai-capture-inbound/mock-specification-update.md`). Copies `specs/019-assistant-connector-and-ai/contracts/assistant-copilot-studio.openapi.yaml` (the connector reads the same file).
- **Hosting.** HTTPS on `127.0.0.1:3447` (DEC-F019-08; 3445 and 3446 are F-017's Outlook mocks; `ASSISTANT_MOCK_PORT` changes it), the shared local certificate, TLS 1.2 or higher. Started by `npm run start:local` as the part `assistant-mock`.
- **Who may call.** The run credential in `x-srih-mock-run` and a mock JWT for the audience `https://api.powerplatform.com`, signed by the identity mock's run keys (AST-01); the JWT's `scp` must hold the agent-invoke permission (AST-11).

| File | What it holds |
|---|---|
| `server.ts` | Routes (start, ask, `/_srih/health`, `/_srih/description`), the order of checks, the run state, the status view and field log |
| `rules.ts` | AST-01 to AST-07, AST-11 and AST-12, one function each; the shape of a capture request (AST-13) and the names the field log gives its fields |
| `capture-proposals.ts` | AST-13: the fingerprint of a capture request, the scripted reply for a known source, the requested-fields filter and the trap activities |
| `briefing-lines.ts` | AST-14: the seed entry for a briefing lines request (subject, time frame, roles as a set, user), the candidate filter and the `srih.briefingLines` event; the test-only `plantBriefingLines` sits in `server.ts` |
| `answers.ts` | The reply stream: one message per answer part with its citations; the write refusal event; the `srih.declined` event |
| `faults.ts` | AST-09: `down` 503, `slow` 10,000 ms, `throttled` 429 + `Retry-After`, `bad_data` a malformed stream, `duplicate` every activity twice |
| `description.ts` | The description: version, copied interface, AST-01 to AST-14, what it leaves out, no change notifications |
| `tokens.ts` | The user's assistant token in simulated mode, signed with the identity mock's keys |

**Order of checks for a question:** token (AST-01, AST-11) → the run's fault (AST-09) → a planted answer (tests only) → the decline (AST-12) → the parts the user may see (AST-03). A decline is a seed question of kind `off-topic` or `opinion`: one `srih.declined` event with no text, no citation and no value, for any user with a valid token, with no added delay. `duplicate` is applied last, so a decline then holds the event twice. What the mock leaves out: the real agent's judgement of what is off-topic.

**A capture proposal request (AST-13)** is one event activity `srih.captureProposalRequest` in a new conversation, after the same token and fault checks. Its value must fit `CaptureProposalRequestValue` of `specs/020-ai-capture-inbound/contracts/assistant-capture-proposal.schema.json` (a note, a missing body or an extra property is a 400). The mock computes a fingerprint (SHA-256 of kind, subject, sender or organiser address and time, one to a line) and answers the seed's `captureProposals` entry with that fingerprint as one `srih.captureProposal` event; any other source gets a stream with no such event. A field not in `requestedFields` is left out. A trap entry adds an action activity, a `srih.writeRefused` event, a message with a link, or an undeclared property inside the value. The mock never reads the answer key. Its field log names each received field by path (`activity.value.subject`) with its class, and never a value.

Reset (mock control or `resetRun`) returns the run to its seed with an empty status view and field log; open conversations are forgotten.
