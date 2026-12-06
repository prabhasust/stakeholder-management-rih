# Connector and mock specification changes (D11, D15 deltas): CON-11 and the assistant mock (F-028)

**Ready for review (G3).** F-028 adds no connector and no mock. It uses six existing connectors, each with its specification and mock already merged. Only CON-11 and the assistant mock change; this file states the change against F-019's `connector-specification.md` (`fb18afe84423`) and `mock-specification.md`. The other five are used unchanged.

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

- **§2 Operations:** unchanged (`askQuestion`, `health`, `capabilities`).
- **§7 Reply mapping:** event `srih.declined` → reply kind `declined`. Precedence `srih.writeRefused` > `srih.declined` > message > no message. Text alongside a decline event is dropped. Any other event name is dropped, as today.
- **§5 Data classes:** unchanged; the decline event carries no field the hub keeps.
- **§6 Resilience:** unchanged. A `declined` reply is a success for the breaker (not counted).
- **§10 What the simulation cannot prove:** add "whether the real agent declines off-topic and opinion prompts, and whether it declines every opinion prompt by the same event whatever person is named" (T-HAND-06).
- **§12 Certification checklist:** add "the agent's topics are exactly those of `assistant/hub-assistant.configuration.yaml` at the released version: the change-request topic (`srih.writeRefused`) and the two decline topics (`srih.declined`); knowledge, excluded columns, web search, tools, cross-region and transcripts match the file (T-HAND-07, T-HAND-08)".
- **Tests:** T-DECL-02 (unit), T-CTRD-01 (b) (contract).

## Assistant mock changes (against F-019 mock specification)

- **New rule AST-12:** a seed question of kind `off-topic` or `opinion` gives one `srih.declined` event and no message, for any user with a valid token. Applied after AST-01 (token) and AST-11 (invoke permission), before AST-03 (parts). It never echoes the question, a name or a topic. No added delay.
- **AST-02 (match):** unchanged (exact match after trimming). The new kinds are matched the same way.
- **AST-04:** `unverified-stakeholder` questions have no parts (SB-06), so they give the "unknown question" reply.
- **Description (`description.ts`):** version raised; rule list gains AST-12; "what it leaves out" gains "the real agent's judgement of what is off-topic: the mock declines only the seeded prompts".
- **Seed:** `sys-009` re-derived at pack 2.9.0 with 79 questions.
- **Tests:** T-DECL-01, T-CTRD-01 (b), T-PACK-04 (start-up within 300 s).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/connector-specification.md` | merged F-019 | `fb18afe84423` |
| `mocks/assistant/rules.ts` (observed only) | merged F-019 | `6b7e653d39da` |
| `connectors/assistant/reply-reader.ts` (observed only) | merged F-019 | `24696b3933ee` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
