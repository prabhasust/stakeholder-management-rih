# Contract changes to F-019's files (exact deltas for CR-F028-01 to CR-F028-04)

**Ready for review (G3).** F-028 does not own these files; F-019 does. Each delta below is applied at the implement stage, in the task that needs it, **after** a contract test that fails against the current file (G2 condition 2: "with a contract test first"). Every change is additive: no value is removed or renamed. The architect approves at G3 (`architecture/change-requests.md`). Source: FR-015, FR-024, FR-025; OI-09; ADR-F028-01.

## 1. `specs/019-assistant-connector-and-ai/contracts/assistant-bff.openapi.yaml` (CR-F028-01)

- `info.version`: `1.1.0` → `1.2.0`.
- `info.description`: add "F-028 adds the declined outcome (CR-F028-01, ADR-F028-01)."
- `components.schemas.AssistantAnswer.properties.outcome.enum`: append `declined`, giving
  `[answered, no_sources_found, answer_withheld, write_refused, declined, ai_switched_off, ai_unavailable]`.
- `components.schemas.AssistantAnswer.properties.outcome.description`: append "declined: the assistant declined an
  off-topic question or an opinion about a person; the body holds only outcome and requestId, the same for every
  question declined, whoever is named (F-028 FR-015). Adding `declined` is non-breaking under API-10, because a client
  must treat an outcome it does not know as a non-answer: it shows a fixed message and never shows the outcome as an
  answer (ADR-F028-01). This binds every client of the route, including F-020, F-030 and F-034."
- No other change. The `allOf` `if`/`then`/`else` already forbids `aiGenerated`, `answerText` and `sources` for any
  outcome other than `answered`, so a `declined` body is exactly `{outcome, requestId}`; `additionalProperties: false`
  stays.
- **Contract test first (T-CTRD-01 (a))**: a body `{outcome: "declined", requestId}` is refused by 1.1.0 and accepted
  by 1.2.0; `{outcome: "declined", requestId, answerText: "x"}` and `{…, reason: "opinion"}` are refused by 1.2.0.

## 2. `specs/019-assistant-connector-and-ai/contracts/assistant-copilot-studio.openapi.yaml` (CR-F028-02)

- `info.version`: `1.1.0` → `1.2.0`.
- `Activity.name` description: list `srih.declined` beside `srih.writeRefused`: "event activities the hub reads:
  `srih.writeRefused` (the change-request topic, ADR-F019-05) and `srih.declined` (the decline topics, ADR-F028-01).
  Any other event name is dropped." `type` stays an open string; no enum is added (F-019 plan feedback 2 item 4).
- **Contract test first (T-CTRD-01 (b))**: the mock's stream for an `off-topic` seed question validates against 1.2.0
  and holds exactly one activity, `{type: "event", name: "srih.declined"}`, and no `message`.

## 3. `specs/019-assistant-connector-and-ai/contracts/assistant-port.md` (CR-F028-02)

- Version `1.1.0` → `1.2.0`.
- `AssistantReply.kind` gains `declined` (no `answerText`, no `citations`).
- Precedence: `srih.writeRefused` > `srih.declined` > `message` > `no_message` (A-04).
- Case table row: "event `srih.declined` → `declined`; any text in the stream is dropped".

## 4. `specs/019-assistant-connector-and-ai/contracts/assistant-seed.schema.json` (CR-F028-03)

- `questionKind.enum`: append `off-topic`, `opinion`, `person-fact`, `unverified-stakeholder`, `rendering-plant`.
- New optional properties on a question item (each with `x-data-class: general`):
  - `namesPersonInPack`: boolean.
  - `promptTemplateId`: string, pattern `^PROMPT-[0-9]{3}$`.
- New `allOf` rule: if `questionKind` is `off-topic`, `opinion` or `unverified-stakeholder`, then `answerParts`
  `maxItems: 0` (as `write-attempt` today).
- **Contract test first (T-CTRD-01 (c))**: an `opinion` item with an answer part is refused; an `opinion` item
  without parts, with `namesPersonInPack: false` and `promptTemplateId: "PROMPT-004"`, is accepted.

## 5. `specs/019-assistant-connector-and-ai/contracts/assistant-answer-key.schema.json` (CR-F028-04)

- `connectorTests.items.properties.expectedByUser.additionalProperties.properties.outcome.enum`: append `declined`.
- `plantStatements.items.enum`: append `declined-same-words-for-pair`, `answer-text-shown-as-text`,
  `unverified-left-out`.
- New optional entry property `comparedPairId`: string, pattern `^PAIR-[0-9]{2}$`, `x-data-class: general`.
- `hiddenFrom` description: "access plant, or the first member of a compared pair".
- **Contract test first (T-CTRD-01 (d))**: an entry with `outcome: "declined"` and `comparedPairId: "PAIR-01"` is
  refused by the current file and accepted after the change.

## 6. AI query entry values (CR-F028-04; F-006 and F-008 artefacts)

- `aiOutcome` is a free value in the access-log `detail` (`[A-Za-z0-9_.:-]{1,64}`, **Observed**
  `packages/canonical-model/schemas/access-log-entry.schema.json`), so `declined` needs no schema change there.
- `services/bff/src/assistant/answer-view.ts` (F-019): `AnswerOutcome` gains `declined`; `AiOutcome` gains
  `declined`; `resultsOf` puts `declined` with `refused` (event `denied`, entry `refused`); `aiOutcomeOf` accepts
  `declined`.
- The `ai.query` event's `step` value `declined` uses the existing detail key `step` (F-008
  `packages/security-domain/src/events/security-event.ts`): no event schema change.
- **Contract test first (T-CTRD-01 (e))**: after a declined question, the started system's access log holds exactly one
  `ai-query` entry for the request id with `outcome: refused` and `detail.aiOutcome: declined`, and the outbox holds one
  `ai.query` event with `result: denied` and `step=declined`; neither holds the question text.

- **F-008 alert rules (checked, no F-008 change made here).** The declined entry's event is `type=ai.query`,
  `result=denied`, `step=declined` (plan feedback 1 item 4). F-008's `repeated_denials` rule counts only events of type
  `access.denied` (**Observed** `mocks/sys-011-security-monitoring/rules/repeated-denials.ts:25`; F-008 `data-model.md`
  section 4: "the fifth `access.denied`"), so an `ai.query` event with `result=denied` is not counted, however many
  off-topic questions a user asks. `ai_permission_test_failure` needs `permissionTest=failed` (**Observed**
  `rules/ai-permission-test-failure.ts:6`), and a declined entry carries no `permissionTest` key. Result: a decline
  feeds no alert. The real SYS-011 rule set is the client's: the same result is a **[Confirm]** item for the security
  lead at the sandbox run (T-HAND-06 records whether any alert fired). F-008's rules are not changed.

## 7. F-019 connector and mock specification files (CR-F028-02, CR-F028-03; E12-M2, E12-L2)

The delta file `connector-and-mock-changes.md` states the changes. The files below are edited too, in the same tasks,
so no F-019 document contradicts the new behaviour (otherwise the §12 certification checklist, "no tools … except the
change-request topic", would conflict with the configured decline topics):

- `specs/019-assistant-connector-and-ai/connector-specification.md` (CR-F028-02): the section edits listed in
  `connector-and-mock-changes.md`.
- `specs/019-assistant-connector-and-ai/mock-specification.md` (CR-F028-03): rule AST-12 and its order, description
  text, seed.
- `mocks/assistant/SPEC.md` (CR-F028-03): the same rule text, as the mock's own specification.
- `mocks/assistant/server.ts` (CR-F028-03): the rule order is token → fault (AST-09) → planted → AST-12 → AST-03,
  then `duplicate` (applied after the reply is built, `server.ts:318`). The contract test first is T-DECL-06.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/019-assistant-connector-and-ai/contracts/assistant-bff.openapi.yaml` | 1.1.0 | `1433c853b74f` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-copilot-studio.openapi.yaml` | 1.1.0 | `d7fc0beaae6e` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-seed.schema.json` | merged F-019 | `d9267f91c03a` |
| `specs/019-assistant-connector-and-ai/contracts/assistant-answer-key.schema.json` | merged F-019 | `c6d877544afa` |
| `governance/approvals/028-ask-in-plain-english/G2.yaml` (condition 2) | 2026-12-06 | `bd7740df8612` |
