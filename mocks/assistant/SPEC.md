# Assistant mock (SYS-009) — what it is and how to read it

The approved specification is `specs/019-assistant-connector-and-ai/mock-specification.md` (D15). This file points to it and says where each part lives. Where this mock and that specification differ, the mock is changed, not the specification; any difference is listed in `specs/019-assistant-connector-and-ai/implementation-notes.md`.

- **Test-only.** Never deployed; synthetic data only; product code never imports this folder (T-MCK-09).
- **Version** 1.1.0 (F-028 adds AST-12, the decline). Copies `specs/019-assistant-connector-and-ai/contracts/assistant-copilot-studio.openapi.yaml` (the connector reads the same file).
- **Hosting.** HTTPS on `127.0.0.1:3447` (DEC-F019-08; 3445 and 3446 are F-017's Outlook mocks; `ASSISTANT_MOCK_PORT` changes it), the shared local certificate, TLS 1.2 or higher. Started by `npm run start:local` as the part `assistant-mock`.
- **Who may call.** The run credential in `x-srih-mock-run` and a mock JWT for the audience `https://api.powerplatform.com`, signed by the identity mock's run keys (AST-01); the JWT's `scp` must hold the agent-invoke permission (AST-11).

| File | What it holds |
|---|---|
| `server.ts` | Routes (start, ask, `/_srih/health`, `/_srih/description`), the order of checks, the run state, the status view and field log |
| `rules.ts` | AST-01 to AST-07, AST-11 and AST-12, one function each |
| `answers.ts` | The reply stream: one message per answer part with its citations; the write refusal event; the `srih.declined` event |
| `faults.ts` | AST-09: `down` 503, `slow` 10,000 ms, `throttled` 429 + `Retry-After`, `bad_data` a malformed stream, `duplicate` every activity twice |
| `description.ts` | The description: version, copied interface, AST-01 to AST-12, what it leaves out, no change notifications |
| `tokens.ts` | The user's assistant token in simulated mode, signed with the identity mock's keys |

**Order of checks for a question:** token (AST-01, AST-11) → the run's fault (AST-09) → a planted answer (tests only) → the decline (AST-12) → the parts the user may see (AST-03). A decline is a seed question of kind `off-topic` or `opinion`: one `srih.declined` event with no text, no citation and no value, for any user with a valid token, with no added delay. `duplicate` is applied last, so a decline then holds the event twice. What the mock leaves out: the real agent's judgement of what is off-topic.

Reset (mock control or `resetRun`) returns the run to its seed with an empty status view and field log; open conversations are forgotten.
