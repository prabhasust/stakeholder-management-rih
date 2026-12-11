# Connector specification update (D11 delta): CON-11 Assistant, operation `proposeCaptureFields` (F-020)

**Ready for review (G3).** This file changes F-019's `specs/019-assistant-connector-and-ai/connector-specification.md` through CR-F020-02, section by section. A section not named here is unchanged. Sources: spec FR-001, FR-003, FR-004, FR-026, FR-027, FR-029 to FR-031; ADR-F020-03; `contracts/assistant-capture-proposal-port.md` (port 1.3.0 delta); `contracts/assistant-capture-proposal.schema.json`; `data-model.md` §1 and §7. Labels as `plan.md`.

## 1. Identity

Unchanged: CON-11, SYS-009, `connectors/assistant/`, tech lead as owner. The version rises 1.0.0 → 1.1.0. It now copies the vendor contract with the two capture event names and values added by reference. Requirement IDs served gain F-020 FR-001, FR-003, FR-004, FR-026, FR-027, FR-029 to FR-031. Mock: `mock-specification-update.md` (D15 delta).

## 2. Pattern and port

Unchanged pattern: BFF + connector (IA-01). The port is `AssistantPort` **1.3.0**, which adds `proposeCaptureFields` (`assistant-capture-proposal-port.md`). It is called only by `services/bff/src/capture/ai/proposal-request.ts`, inside `requestCaptureProposal`, as the item's owner.

## 3. Operations

| Operation | What it does | Calls |
|---|---|---|
| `askQuestion` | unchanged (F-019) | unchanged |
| **`proposeCaptureFields`** (new) | Sends one item's source content as the user, in a new conversation, as one event activity `srih.captureProposalRequest`. It reads the whole stream and keeps exactly one event `srih.captureProposal`. It projects that event's value onto the declared properties, validates it, and returns `proposal` or `no_proposal` | `startConversation`, then one activity in the conversation **[Confirm]** |
| `health` | unchanged | unchanged |
| `capabilities` | `["askQuestion", "proposeCaptureFields", "health", "capabilities"]` (F-019 T-OPS-01 updated) | none |

The new operation creates, changes or deletes no record, sends no message and reaches no other system. It is a read, safe to ask again (FR-030).

## 4. Authentication and permissions

Unchanged. Every call carries the signed-in user's delegated token: a mock JWT in simulated mode, and in sandbox the BFF's on-behalf-of exchange (F-019 S-03, T-OBO-01). A `service` identity is refused with `forbidden` and no call. No new permission: the operation uses the same agent-invoke permission (DEC-F019-04, still open). The log writer `ai-suggestion-log-writer` is a CON-08 identity, not a CON-11 one (ADR-F020-05).

## 5. Data

| Direction | Fields (`CaptureProposalRequestValue` / `CaptureProposalReplyValue`) | Classes |
|---|---|---|
| Out | `subject`, `body` | restricted |
| Out | `from`, `to`, `organiser`, `attendees` (name, address) | general-personal |
| Out | `requestIdentifier`, `sourceKind`, `requestedFields`, `sentAt`, `startsAt`, `endsAt`, `bodyCut`, `instructionsVersion` | general |
| In | `summary.text`, `people[].name`, `deadlines[].title`, `deadlines[].dateAsWritten` | restricted |
| In | `sentiment` | **opinion** (inbound only; DEC-F020-16) |
| In | ids, spans, `madeBy`, `dueDate` | general |

- **Where the classes come from.** Every scalar in `assistant-capture-proposal.schema.json` carries `x-data-class`. `mapping.ts` `loadVendorContract` adds the request value's classes to the outgoing map when it loads the contract, as it does for `activity.text`. A field without a class stops the load.
- **Filter.** F-002's `filterDataClasses` runs before every send with SYS-009's approved classes (`general`, `general-personal`, `sensitive`, `restricted`). No outgoing field is `opinion`, `security` or `prohibited`:
  - there is no `note` source kind, so no note text is sent (FR-004);
  - there is no attachment field (P-12);
  - no field is taken from a hub record (FR-003).
- **Location** passed to the filter: unchanged ("Australia" in simulated mode on loopback; `CON11_PROCESSING_LOCATION` in sandbox).
- **Inbound sentiment.** The catalogue's SYS-009 `data_classes` list no `opinion`. The value is never sent; whether the list governs inbound values is DEC-F020-16 (catalogue owner, compliance owner).

## 6. Limits and behaviour

The F-019 rules are reused unchanged (DEC-F019-06, DEC-F019-15):
- attempt 20,000 ms and budget 28,000 ms;
- one retry, only for a time-out, 429, 502, 503 or 504;
- Retry-After in seconds or as a date;
- the breaker (5 failures in 30,000 ms; it counts `timeout`, `unavailable` and `throttled`);
- the per-user request limit (`CON11_REQUEST_LIMIT`);
- TLS 1.2 or higher.

New input limits (DEC-F020-05):

| Item | Value |
|---|---|
| Body sent | ≤ 32,000 characters as written; cut by the BFF, `bodyCut: true` |
| To / attendees | ≤ 25 (F-018's cap) |
| `requestedFields` | 1 to 7, Suggest-mode fields only |
| Reply value | the schema's limits (wider than the BFF's caps, on purpose: values beyond a cap are dropped by PC checks, not turned into `bad_data`) |

## 7. Errors

Vendor HTTP errors map exactly as F-019 §7. Reply handling for the new operation:

| Reply | Result |
|---|---|
| One `srih.captureProposal` event whose value, after projection, validates | `proposal` (success), with `droppedActivityCount` and `droppedPartCount` |
| The same event value twice (`duplicate` fault) | one `proposal` |
| Two events with different values | `bad_data` |
| A projected value that still fails the schema | `bad_data` (whole reply; nothing partial, FR-026) |
| Undeclared properties inside the value (an action, a link, an instruction, an extra field) | dropped and counted; never carried out (FR-029) |
| Any other activity: a message, a card, a suggested action, `srih.writeRefused`, `srih.declined`, any other event | dropped and counted (ADR-F019-05 rule extended) |
| No `srih.captureProposal` event | `no_proposal` (success) |

The BFF maps `unavailable`, `unauthorised` and `forbidden` to `aiOutcome` `ai_unavailable`. `throttled`, `timeout` and `bad_data` keep their names. Each gives `proposalState` `not_available` (data-model §1.4, §1.5).

## 8. Modes

Unchanged. The four sandbox conditions apply to this operation as to `askQuestion` (FR-031): `CON11_PROCESSING_LOCATION=Australia`, `CON11_CROSS_REGION_MOVEMENT_OFF=true`, `CON11_PERMISSION_APPROVED=true` and `CON11_SPEND_CAP_IN_FORCE=true`. An unmet condition refuses sandbox at start. Live is refused. Two more conditions apply to this operation in sandbox: `CON11_LOG_WRITER_CONTROL_VERIFIED=true` (T-SBX-03) and `CON11_NFR_AI_12_APPROVED=true` (section 12). A new setting, `CON11_CAPTURE_INSTRUCTIONS_VERSION`, is read from the header of `connectors/assistant/instructions/capture-proposal.md` and sent as `instructionsVersion` (NFR-AI-10).

**As built (T075, 10 Dec 2026).** `CON11_CAPTURE_INSTRUCTIONS_VERSION` is not an environment variable: the connector reads the version from the header of `instructions/capture-proposal.md` when it starts (`loadCaptureInstructionsVersion`, tested by T-VER-01) and sends it as `instructionsVersion`. The two extra sandbox conditions are declared next to the four others in `connectors/assistant/settings.ts`. The port is 1.3.0 and `capabilities` lists the four operations, as written above.

## 9. Tests

Added for this operation (detail: `test-strategy.md`). All run in simulated mode; IT-115 sandbox parity is run by a person.

| Test | Simulated | Sandbox |
|---|---|---|
| Contract (parity): every mock reply and every request against `assistant-capture-proposal.schema.json` (T-CTR-01, T-CTR-02) | yes | by a person (T-SBX-01) |
| Fault: down, slow (10 s), throttled (429), bad data, duplicate (T-FLT-01 to T-FLT-05) | yes | by a person |
| Classification filter: the outgoing map from `x-data-class`; no opinion, security or prohibited field; note refused (T-DCF-01, T-SEND-05) | yes | by a person |
| No item lost on failure: nothing stored, asked again at the next opening (T-FLT-01) | yes | — |
| One request identifier in the BFF, connector and mock logs (T-RID-01) | yes | by a person |
| Projection drops undeclared parts and other activities (T-INJ-02, T-INJ-03) | yes | by a person |
| `capabilities()` lists four operations (F-019 T-OPS-01, updated) | yes | — |
| Sandbox conditions refuse the operation (T-MODE-01) | yes | — |

## 10. What the simulation cannot prove

In addition to F-019 §10:
- **Proposal quality**: the right people, roles, topics, sentiment and commitments. The mock's replies are scripted from the answer key, so the scoring run proves only the scoring (FR-039; SIM §13). Evidence is the person-run sandbox scoring (T-SBX-02).
- **Real injection resistance** of the agent on trap emails and meetings (IT-37, NFR-AI-08). The hub's own controls (projection, drop, nothing executed, a person decides) are proved in simulation; the agent's behaviour is not.
- **Real event-activity support**: whether a Copilot Studio topic is triggered by an incoming event activity and replies with an event carrying a JSON value **[Confirm]** (ADR-F020-03). The fallback, a message whose text is the JSON value, changes `capture-proposal-reader.ts` only, but it needs a new ADR, and E09 and E12 again, before it is used (section 12).
- **Real offsets**: whether the agent's `spans` point into the same plain text the hub sent.
- **The real store's RS-24 control** for the log writer: update only while `action` is null (plug-in or column rule) **[Confirm]** (DEC-F020-02).
- **Processing location** and cross-region data movement for capture content (NFR-AI-01; spec OI-04).

## 11. Operations

Unchanged diagnostic per call, with `operation: proposeCaptureFields` and the dropped part count. Never text or a token. The AI query entry (door `capture`) records every proposal request.

## 12. Certification checklist additions (for a person before live)

- The agent's capture topic (triggered by `srih.captureProposalRequest`) calls **no tool, action or connector**. It emits only `srih.captureProposal`. It is listed in the agent's configuration file at the released version (threat A-05, LLM06).
- The agent's **web search is off** and its **knowledge sources are limited to approved hub sources** (confirmed Dataverse records and the hub's SharePoint libraries), as NFR-AI-04 requires. A person checks both in the agent's configuration at T-SBX-02 and records the result.
- The capture topic's instructions match `connectors/assistant/instructions/capture-proposal.md` at the version the hub sends (`instructionsVersion`), released through the pipeline (NFR-AI-10).
- Data movement across regions confirmed off for the agent's environment, and the location recorded Australia (MS-27, NFR-AI-01, spec OI-04).
- The AI spend cap is in force before any sandbox capture run (spec OI-03).
- Sandbox contract and fault tests for the operation passed (T-SBX-01). The scoring run against the real agent has been reported against the SYN §10.3 targets (T-SBX-02). Every trap item has been checked: no action, write or message resulted.
- **Sandbox preconditions, enforced like the four CON-11 conditions (section 8):** (a) T-SBX-03: the real store's control for the log writer's single outcome update (RS-24b) is in place and checked by the security lead; the writer is not used in sandbox before that; (b) the NFR-AI-12 approval is recorded (OI-07). Either unmet refuses sandbox at start, through the settings `CON11_LOG_WRITER_CONTROL_VERIFIED=true` and `CON11_NFR_AI_12_APPROVED=true` (a person sets each only after the evidence exists). **Who reads them and where they are declared:** both are read only by the CON-11 connector's start-up condition check in `connectors/assistant/` (the component that reads the four other `CON11_` conditions), and both are declared in the sandbox environment profile's CON-11 settings block next to those four and listed in this section. The BFF reads neither.
- **Sentiment outside simulation**: Suggest is refused in this build whatever sign-off is entered, until DEC-F020-16 is closed and a later feature defines the sign-off record (data-model section 8). This is a BFF rule, not a connector setting; no `CON11_` setting is involved.
- If the ADR-F020-03 fallback (a message reply carrying the JSON) is ever used, it needs a **new ADR**, and E09 and E12 run again.
- E09 and E12 reviews; NFR-AI-11 approval. E09 runs again at G5 on the content of the instruction file.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/D11-connector-specification.md` | 2.7.0 | `8723d607710c` |
| `specs/019-assistant-connector-and-ai/connector-specification.md` | F-019 | `333bc75d9e3d` |
| `specs/020-ai-capture-inbound/contracts/assistant-capture-proposal.schema.json` | plan stage | `ac245e2cf327` |
| `specs/020-ai-capture-inbound/contracts/assistant-capture-proposal-port.md` | port 1.3.0 delta | `baa78f025564` |
| `specs/020-ai-capture-inbound/data-model.md` | plan stage, revised after feedback 1 | `14a5b46b9b13` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
