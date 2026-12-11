# AssistantPort 1.3.0 delta: `proposeCaptureFields` (in-process; CON-11)

**Ready for review (G3).** The one operation F-020 adds to CON-11, through **CR-F020-02** on F-019's `contracts/assistant-port.md` (1.2.0 → 1.3.0), `connectors/assistant/port.ts` and the vendor contract `assistant-copilot-studio.openapi.yaml`. F-019's port is closed to `askQuestion`, `health` and `capabilities` (**Observed** `ASSISTANT_OPERATIONS`, `connectors/assistant/port.ts:59`; T-OPS-01), so the change goes through F-019's artefacts as F-028 did for `declined` (CR-F028-02), not by a second connector (P3). Names and limits are those of `../data-model.md` §1 and §7.

## Operation

```ts
proposeCaptureFields(
  request: CaptureProposalRequest,
  context: AssistantCallContext,          // F-019, unchanged: { identity: {kind: "signed-in"; reference}, userToken, requestContext }
): Promise<ConnectorResult<CaptureProposalReply>>
```

`ASSISTANT_OPERATIONS` becomes `["askQuestion", "proposeCaptureFields", "health", "capabilities"]`; T-OPS-01 (F-019) is updated to the four.

### Input `CaptureProposalRequest`

| Field | Type | Rule |
|---|---|---|
| `requestIdentifier` | uuid v4 | the item's `requestId`; sent as `x-ms-client-request-id` (F-019 FR-016) |
| `sourceKind` | `"email" \| "meeting"` | `note` is not a value: a note can never be sent (FR-004). Anything else → `bad_data` before any call |
| `requestedFields` | non-empty set of `AiField` | only fields in Suggest mode for this user; never `sentiment` for a user without the column profile (FR-022) |
| `subject` | string ≤ 255 | |
| `from` (email) / `organiser` (meeting) | `{name ≤ 80, address ≤ 254}` | |
| `to` (email) / `attendees` (meeting) | ≤ 25 of the same | F-018's cap |
| `sentAt` (email) / `startsAt`, `endsAt` (meeting) | date-time | |
| `body` | plain text ≤ 32,000 characters as written | cut by the BFF (DEC-F020-05) |
| `bodyCut` | boolean | true when the body was cut |
| `instructionsVersion` | string `^[0-9]+\.[0-9]+\.[0-9]+$` | the capture instruction file's version (NFR-AI-10) |

The connector sends these as **one event activity** named `srih.captureProposalRequest` whose `value` is the object above (vendor schema `assistant-capture-proposal.schema.json#/$defs/CaptureProposalRequestValue`), in a new conversation, as the signed-in user (F-019's on-behalf-of rule in sandbox). The data-class map is read from that schema's `x-data-class` (F-019 `mapping.ts` `loadVendorContract`); a field with no class stops the contract load. `body` and `subject` are `restricted`; names and addresses `general-personal`; the rest `general`. SYS-009 may receive all four (**Observed** `SYS_009_APPROVED_DATA_CLASSES`). No field of class `opinion`, `security` or `prohibited` exists in the request, so the filter can never let one through (FR-003, SIM-MCK-10).

### Reply `CaptureProposalReply`

| `kind` | When | Content |
|---|---|---|
| `proposal` | the stream holds exactly one event activity named `srih.captureProposal` whose `value`, **after projection**, validates against `CaptureProposalReplyValue` | `value` (projected, then validated), `droppedActivityCount` and `droppedPartCount` |
| `no_proposal` | the stream ends with no such event (for example the mock does not know the source) | `droppedActivityCount` |

- Every other activity (a message, a card, a suggested action, an event of any other name, including `srih.writeRefused`) is **dropped** and counted in `droppedActivityCount`; nothing is carried out (FR-029; F-019 ADR-F019-05 rule extended).
- **Duplicates**: two `srih.captureProposal` events with the same `value` (the mock's `duplicate` fault) count as one; two with different values are `bad_data` (never a partial or mixed proposal, FR-026).
- **Projection** (`capture-proposal-reader.ts`): the received `value` is first reduced to the properties the schema declares, at every level; any other property (an action, a write or tool request, a link, an instruction, an extra field) is dropped, counted in `droppedPartCount`, and never carried out (FR-029, Story 7 sc. 3).
- A projected `value` that still fails the schema (a declared property of the wrong type or beyond its limits) → `bad_data` (the whole reply; nothing partial, FR-026).

### Failures (F-019's case table, reused unchanged)

| Vendor answer | Category | Retried? |
|---|---|---|
| 400 | `bad_data` | no |
| 401 / 403 | `unauthorised` / `forbidden` | no |
| 404, 500, connection refused or reset | `unavailable` | no (IA-09; DEC-F019-15) |
| 502, 503, 504, attempt time-out | `unavailable` / `timeout` | once (DEC-F019-06) |
| 429 with Retry-After ≥ the time left | `throttled` | no |
| No complete stream within the 28,000 ms budget | `timeout` | — |

The breaker, per-user request limit, data-class filter, mode selection and sandbox conditions (`CON11_PROCESSING_LOCATION`, `CON11_CROSS_REGION_MOVEMENT_OFF`, `CON11_PERMISSION_APPROVED`, `CON11_SPEND_CAP_IN_FORCE`, and F-020's two, `CON11_LOG_WRITER_CONTROL_VERIFIED` and `CON11_NFR_AI_12_APPROVED`) apply to this operation exactly as to `askQuestion` (FR-031): an unmet sandbox condition refuses the call before it is made (`AssistantSettingsError` at start, naming each unmet one; F-019 T-MODE-03; F-020 T-MODE-01). Live is refused. **As built (T025):** the two F-020 conditions are read in `settings.ts` with the other four, so they refuse sandbox for `askQuestion` too; the connector adds `instructionsVersion` itself from the header of `instructions/capture-proposal.md` and replaces any value a caller gives; a request that does not fit `CaptureProposalRequestValue` (a note, a missing body, an undeclared field) is `bad_data` before any call; the connector's diagnostic carries the request's own `requestIdentifier` and the dropped part count; the event is sent through an optional `sendEventInConversation` of the conversation client. The vendor contract file of F-019 is not changed: the two capture event shapes are read from `assistant-capture-proposal.schema.json` by `mapping.ts`.

## Identity rule

A `service` identity is refused with `forbidden` and no call (F-019 S-01). The BFF calls this only inside `requestCaptureProposal`, as the item's owner (FR-002, NFR-SEC-A11).

## What the mock does (AST-13, CR-F020-02)

- Reads `captureProposals[]` from its seed (`ai-capture-seed.schema.json`).
- Computes `sourceFingerprint` from what it received (`../data-model.md` §10.4) and answers the matching entry's scripted `reply` as the event `srih.captureProposal`, plus the entry's `extraActivities` (trap content the hub must drop); no match → a stream with no such event (`no_proposal`).
- Leaves out of `value` every field not in `requestedFields` (FR-025), so the hub never receives an Off field's value.
- Records in its field log the field names and classes received (F-019 AST-07), never their text.
- Applies F-002's five fault modes to this route as to `askQuestion`.
- Calls no AI model (OI-01 of F-019; SIM §5.16).

## Version

1.3.0 of the port (F-019 1.2.0 plus this operation). The vendor contract gains the two event names and the two value schemas, by reference to `assistant-capture-proposal.schema.json`.
