# Connector and mock specification changes (D11, D15 deltas): CON-11 and the assistant mock (F-028)

**Ready for review (G3).** F-028 adds no connector and no mock. It uses six existing connectors, each with its specification and mock already merged. Only CON-11 and the assistant mock change; this file states the change against F-019's `connector-specification.md` (`fb18afe84423`) and `mock-specification.md`. The other five are used unchanged. **The F-019 files are edited, not overridden**: `connector-specification.md`, `mock-specification.md`, `mocks/assistant/SPEC.md` and `mocks/assistant/server.ts` are brought under CR-F028-02 and CR-F028-03 (`architecture/change-requests.md`), each edited in the task that needs it, so no F-019 document contradicts the new behaviour. Section numbers below are those of F-019's `connector-specification.md` (**Observed**: §3 Operations, §5 Data, §6 Limits and behaviour, §7 Errors, §9 Tests, §10 What the simulation cannot prove, §12 Certification checklist).

## Connectors this feature uses

| Connector | System | Specification | Mock | Change in F-028 |
|---|---|---|---|---|
| CON-11 | SYS-009 Copilot Studio | F-019 `connector-specification.md` | `mocks/assistant` (F-019) | **Yes** (below) |
| CON-08 | SYS-006 Dataverse | F-005 | records mock | None (reads the new setting row through the existing gateway) |
| CON-05 | SYS-004 SharePoint | F-007 | documents mock | None |
| CON-13 | SYS-011 security monitoring | F-008 | SYS-011 mock | None (new `step` value only) |
| CON-01 | SYS-001 Entra ID | F-004 | identity mock | None |
| CON-04 | SYS-003 Teams | F-010 (tab) | none needed: no data passes through Teams (spec integration table) | None |

## CON-11 changes (against F-019 connector specification)

- **§3 Operations:** unchanged (`askQuestion`, `health`, `capabilities`).
- **§7 Errors, reply rows:** event `srih.declined` → reply kind `declined` (success). Precedence `srih.writeRefused` > `srih.declined` > message > no message. Text alongside a decline event is dropped. Any other event name is dropped, as today. **New row (E12-M1):** "event `srih.declined` twice → one `declined`", beside the existing "same message activity twice → one message". The reply reader returns one reply kind for a whole stream (precedence above), so a repeated decline event still gives one `declined` reply, and so one AI query entry and one outbox event (T-DECL-06 proves it; it fails first if the reader or the BFF counts events).
- **§5 Data:** unchanged; the decline event carries no field the hub keeps.
- **§6 Limits and behaviour:** unchanged. A `declined` reply is a success for the breaker (not counted).
- **§9 Tests:** add T-DECL-02 (unit), T-DECL-06 (`duplicate` on the declined path), T-CTRD-01 (b) (contract).
- **§10 What the simulation cannot prove:** add "whether the real agent declines off-topic and opinion prompts, and whether it declines every opinion prompt by the same event whatever person is named" (T-HAND-06); "whether the real agent answers an opinion prompt as a sourced answer instead of declining: the hub has no control of its own against that (threat model A-28-06, residual risk R-28-01)"; and "the real agent's response timing for a decline (a decline from the real agent may be slower or faster than an answer; T-SPEED-01 measures the mock only)".
- **§12 Certification checklist:** replace "no tools, actions or connectors except the change-request topic" with "no tools, actions or connectors; the agent's authored topics are exactly those of `assistant/hub-assistant.configuration.yaml` at the released version: the change-request topic (`srih.writeRefused`) and the two decline topics (`srih.declined`), none of which calls a tool, action or connector; the platform's system topics are only those the file lists, with escalation and hand-off to a person off; knowledge, excluded columns, web search, **the model's general knowledge (`knowledge.modelGeneralKnowledge: false`)**, the model and its provider and processing location (`model`), cross-region and transcripts match the file (T-HAND-07, T-HAND-08)". Content moderation is a platform setting and is **not** part of the configuration; a person records its value under `vendorSettings` (advisory, E09).

## Assistant mock changes (against F-019 mock specification)

- **New rule AST-12:** a seed question of kind `off-topic` or `opinion` gives one `srih.declined` event and no message, for any user with a valid token. **Order in `mocks/assistant/server.ts` (E12-L2):** token (AST-01, AST-11) → the run's fault (AST-09: down, throttled, bad_data, slow) → planted answer → AST-12 → AST-03 (parts); the `duplicate` fault is applied last, after the reply is built (**Observed** `server.ts:317-318`), so a declined reply under `duplicate` holds the event twice (the case T-DECL-06 covers). AST-12 never echoes the question, a name or a topic. No added delay. A fault mode wins over a decline, so a `down`, `throttled`, `bad_data` or `slow` run never gives `declined`.
- **Files edited with the rule (CR-F028-03):** `mocks/assistant/rules.ts`, `answers.ts`, `server.ts`, `mocks/assistant/SPEC.md`, and F-019's `mock-specification.md` ("Business rules it applies": AST-01 to AST-12; "Fault modes": the `duplicate` row gains "(a decline: the event twice)"; "What it leaves out").
- **AST-02 (match):** unchanged (exact match after trimming). The new kinds are matched the same way.
- **AST-04:** `unverified-stakeholder` questions have no parts (SB-06), so they give the "unknown question" reply.
- **Description (`description.ts`):** version raised; rule list gains AST-12; "what it leaves out" gains "the real agent's judgement of what is off-topic: the mock declines only the seeded prompts".
- **Seed:** `sys-009` re-derived at the new pack version (2.10.0 if F-050 has merged and taken 2.9.0; DEC-F028-01) with 79 questions.
- **Tests:** T-DECL-01, T-DECL-06, T-CTRD-01 (b), T-PACK-04 (start-up within 300 s).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/connector-specification.md` | merged F-019 | `fb18afe84423` |
| `mocks/assistant/rules.ts` (observed only) | merged F-019 | `6b7e653d39da` |
| `connectors/assistant/reply-reader.ts` (observed only) | merged F-019 | `24696b3933ee` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
