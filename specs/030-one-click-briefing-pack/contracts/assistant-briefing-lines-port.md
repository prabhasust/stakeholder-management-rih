# AssistantPort 1.4.0 delta: `proposeBriefingLines` (in-process; CON-11)

**Ready for review (G3).** This is the one operation F-030 adds to CON-11, through **CR-F030-01**. The change lands on:
- F-019's `contracts/assistant-port.md` (1.3.0 after F-020, → 1.4.0);
- `connectors/assistant/port.ts`;
- the vendor contract, by reference to a new schema `assistant-briefing-lines.schema.json`, which is written beside F-020's `assistant-capture-proposal.schema.json` at the first contract task.

It follows F-020's `proposeCaptureFields` (`specs/020-ai-capture-inbound/contracts/assistant-capture-proposal-port.md`) in every rule not stated here (P3). Names and limits are those of `../data-model.md` §10. ADR-F030-02 gives the reasons.

## Operation

```ts
proposeBriefingLines(
  request: BriefingLinesRequest,
  context: AssistantCallContext,   // F-019, unchanged: signed-in identity only; a service identity is refused `forbidden`, no call
): Promise<ConnectorResult<BriefingLinesReply>>
```

`ASSISTANT_OPERATIONS` becomes `["askQuestion", "proposeCaptureFields", "proposeBriefingLines", "health", "capabilities"]`; T-OPS-01 is updated to the five.

### Input `BriefingLinesRequest`

| Field | Type | Rule | Data class |
|---|---|---|---|
| `requestIdentifier` | uuid v4 | the BFF request's id; sent as `x-ms-client-request-id` (FR-026) | general |
| `subjectKind` | `"person" \| "organisation" \| "issue" \| "meeting"` | anything else → `bad_data`, no call. A meeting pack makes **one** call, never one per invitee (DEC-F030-18) | general |
| `subjectId` | uuid | a hub record id; for `meeting`, the uuid v5 of the event id under F-020's namespace, so no calendar id leaves the hub | general |
| `inviteeIds` | 1 to 50 uuid | only for `meeting`: the matched invitees' person ids (data-model §12); refused for any other kind | general |
| `timeFrame` | `TimeFrame` | data-model §1 | general |
| `roleIds` | 0 to 20 uuid | empty = all roles | general |
| `candidateSources` | 1 to 400 `{table, id}` | only ids the BFF found the user may open, eligible (data-model §3) and passing the log rule (research R-07). An empty list means no call is made | general |
| `instructionsVersion` | `^[0-9]+\.[0-9]+\.[0-9]+$` | added by the connector from the header of `connectors/assistant/instructions/briefing-lines.md`; it replaces any value a caller gives | general |

**No record content, name, title, text or hidden value is a field of the request**, so the data-class filter (IA-16) can only ever pass `general` values. This is the change to F-019 FR-015's rule ("question text and request id only"): identifiers of records the user may open, and nothing else (ADR-F030-02).

The connector sends these as one event activity named `srih.briefingLinesRequest`, in a new conversation, as the signed-in user (on-behalf-of in sandbox, F-019).

### Reply `BriefingLinesReply`

| `kind` | When | Content |
|---|---|---|
| `lines` | the stream holds exactly one event activity named `srih.briefingLines` whose `value`, **after projection**, validates against `BriefingLinesReplyValue` | `lines`: 0 to 8 of `{lineType: "relationship-summary" \| "insight", text: 1..1,000, citations: 1..10 of {table, id}}`; `droppedActivityCount`; `droppedPartCount` |
| `no_lines` | no such event | `droppedActivityCount` |

- **Projection** (`connectors/assistant/briefing-lines-reader.ts`, the same steps as `capture-proposal-reader.ts`): undeclared properties are dropped at every level and counted. A message, a card, a suggested action or an event of any other name, including `srih.writeRefused`, is dropped and counted. Nothing is carried out.
- Two identical `srih.briefingLines` events count as one. Two that differ are `bad_data`, so no partial or mixed set is ever returned.
- A declared property of the wrong type or outside its limits is `bad_data` for the whole reply.
- The connector does **not** judge citations. The BFF checks them (data-model §7).

### Failures

F-019's case table, the breaker rule and the 28,000 ms budget are reused unchanged, as in F-020:
- 400 → `bad_data`;
- 401 / 403 → `unauthorised` / `forbidden`;
- 404, 500 or a connection reset → `unavailable`, not retried;
- 502 to 504 or an attempt time-out → retried once;
- 429 with Retry-After ≥ the time left → `throttled`.

Each failure gives the BFF's `ai-unavailable` notice with "From records" lines (FR-024). The sandbox conditions of F-019 and F-020 apply to this operation unchanged. Live is refused.

## What the mock does (rule AST-14, CR-F030-01)

- Reads `briefingLines[]` from its seed (`sys-009`, data-model §13).
- For a `meeting` request the entry is matched on the uuid v5 `subjectId` (the seed holds it for `BRF-MEETING-01` to `-04`), with the same `timeFrame`, `roleIds` and user.
- Finds the entry whose `subjectId`, `timeFrame` and sorted `roleIds` equal the request's and whose `userAlias` is the token's user. No match gives a stream with no `srih.briefingLines` event (`no_lines`).
- Answers that entry's lines as one `srih.briefingLines` event. Before answering it **removes every citation not among the request's `candidateSources`**, and every line left with none. So the mock, like the configured agent, cites only what the hub offered. The BFF still re-checks every citation, so a mock fault cannot leak.
- Test-only `plantBriefingLines` (beside F-019's `plantAnswer`) answers a chosen set, to prove that the BFF drops a line whose citation fails (Story 3 scenario 3) or that is not among the candidates.
- Records in its field log the field names and classes received (AST-07), never values.
- Applies the five fault modes (AST-09) to this route as to `askQuestion`.
- Calls no AI model.

## Version

1.4.0 of the port. The vendor contract gains `srih.briefingLinesRequest` and `srih.briefingLines`, by reference to `assistant-briefing-lines.schema.json` (`$defs/BriefingLinesRequestValue`, `$defs/BriefingLinesReplyValue`, `x-data-class` on every property). `mapping.ts` `loadVendorContract` reads it; a property with no class stops the contract load.
