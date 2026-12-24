# ADR-F029-03: The AI query entry records the asking assistant and the outcome `ask_in_hub`

**Status:** Proposed (G3). **Owner:** architect; security lead; compliance owner (what is recorded about the asker). **Date:** 2026-12-20.

## Context

- Decision SF1 Q4 says the entry records which assistant asked.
- FR-015 says a reply replaced under FR-007 is recorded as "ask in the hub", with the sources read as records used.
- OI-05 says this is a schema change that needs an ADR and a G3 change request.
- **Observed** in F-019's entry (`ai-query-entry.ts:41-110`; F-020 added the optional `subject`, which sets the door): it writes an access-log entry with a free-text `detail`, and an `ai.query` event with a key-value `detail`. Neither has a column for the caller's client.

## Decision

1. `AiQueryEntry` gains an optional `askingAssistant`, the client id from the token (a client id of F-039's `CLIENT_ID` shape; a GUID for the mock identities). It is written as `askingAssistant=<id>` in both `detail` strings. The event's `door` is `assistant-interface` for interface questions.
2. `AiOutcome` gains `ask_in_hub`, in the denied/refused result group with no permission alert.
3. No table or column is added. The entry keeps holding no question or answer text.

## Consequences

- The compliance reviewer can see which assistant asked, for whom, when and with what outcome (Story 5).
- F-008's alert rules are unaffected. `repeated_denials` counts only `access.denied` events (**Observed**, as F-028 recorded), and T-LOG-04 confirms it.
- Ask pane entries are unchanged: there is no `askingAssistant`, and the door stays `assistant`.
- The seven-year rule (NFR-AI-13) is still not enforced by any merged feature. F-029 claims it nowhere and keeps F-028's proposed carrier, F-036 (DEC-F029-09).

## Alternatives considered

- **A new column on `srih_accesslogentry`**: a store schema change for one value that the free-text `detail` already carries in a parsed key-value form. It can be revisited if F-036's audit report needs a filter on it.
- **Recording the assistant's name instead of the client id**: names can change, and the id is what the token proves. The name can be looked up in the profile.

## Sources

F-029 spec FR-015, Q4, OI-05 (`0e69d7cda069`); F-019 `ai-query-entry.ts` (`c6023a4dd98a`), `answer-view.ts` (`d3b2122415cc`); F-028 DEC-F028-07.
