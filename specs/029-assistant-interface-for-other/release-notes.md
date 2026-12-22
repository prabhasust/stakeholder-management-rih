# Release notes (draft): Assistant interface for other assistants (F-029)

**Draft** for the pull request and G5. Simulated mode only. Nothing here was run against a tenant or the real Microsoft 365 Copilot.

## What is new

- **An interface for other assistants.** `POST /api/v1/assistant-interface/questions` takes `{question}` and answers as the signed-in user, with the same checked reply the Ask pane gives. `GET /api/v1/assistant-interface/operations` lists what is offered (read only). The contract is `contracts/assistant-interface.openapi.yaml` 1.0.0.
- **Only general and sensitive content leaves.** A reply that holds anything else, or names a person the user may open, becomes the fixed `ask_in_hub` message. Refusals show no existence of a record or person.
- **A client class check on every route that takes a token.** An approved assistant's token works on the interface only; a token with no client is refused everywhere. Environment profile 1.5.0 adds `identity.hubClientIds` and `assistantInterface.approvedAssistants`.
- **One AI query entry per question**, with `askingAssistant`; refusals logged with a reason.
- **An assistant client mock** (`mocks/assistant-client/`) and an identity-mock option to issue a token for a named client.
- **Pack 2.35.0**: 20 CON-18 questions with answer-key entries, delivery markers, five added `sys-009` questions.
- **A ring-fencing surface and probe door** for the interface.
- **CON-18 settings** (`CON18_*`): simulated only; sandbox and live are refused, naming each missing condition.

## What does not change for users

The Ask pane answers as before. No record, setting or screen changes. Nothing is stored of a question or a reply.

## What is not done, and who decides

- A person must write the directory review record for GEN-038 before the started system runs again (see "Open items for a person at G5" in `implementation-notes.md`).
- The sandbox hand-off (`sandbox-handoff.md`): six tests against the real Copilot, three Copilot settings, conditions and open items OI-02 to OI-04.
- Real timing (NFR-004) is deferred under WVR-PERF-01.
- The secret scan and the Spectral lint are `not run`: a person runs them.

## Rollback

Revert the merge commit and run `npm run generate`. See `run-book.md`.
