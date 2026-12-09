# ADR-F016-06 — "View source" through CON-02, CON-03 and CON-05 as the signed-in user; header only, nothing kept

**Status**: Proposed (privacy and compliance owner consulted; DEC-F016-09 for the calendar read). **Source**: FR-023,
FR-024; FS-INT-05; D12; NFR-PRV-03; DC-07; IA-01.

## Context
The gateways exist with no routes (`services/bff/src/outlook/mail-gateway.ts`, `calendar-gateway.ts`,
`services/bff/src/documents/documents-gateway.ts`). CON-02 reads one message by id from the user's own mailbox and has
no list by design. CON-03's reads need capture opt-in. CON-05 returns a document's `webUrl`. Mail and calendar answer
`not_found` alike for "not yours" and "gone".

## Decision
- `getInteractionSource`: read the interaction as the user; then the source through its gateway as the user; return
  `SourceView` — outcome plus header fields and the source system's own open link. No body, attachment or file
  content; nothing stored or cached (FR-023 "no copy").
- Outcome rules: non-owner + `not_found` → `source_not_yours` (whether or not it exists); owner + `not_found` →
  `source_gone`; document `not_found` → one combined message; connector down, slow, throttled, bad data →
  `source_unavailable`.
- Choosing a source: documents from folders the user may open (`listSourceDocuments`); email or event by pasting its
  Outlook link or id; every chosen source is read once as the user before it is saved.
- Calendar: CR-F016-06 proposes `readEventOpenedByUser` (one event, own calendar, privacy-marked refused, no capture
  opt-in) because opening one event the user chose is not capture. Until DEC-F016-09 approves it, event sources answer
  `source_unavailable`.

## Options considered
1. Copy the source's content into the interaction at capture — a second copy of mail (D12; DC-07). Rejected.
2. Direct browser call to Graph — fails IA-01 (hub access rule on the interaction first) and NFR-INT-06. Rejected.
3. A list of the user's recent mail for the picker — CON-02 deliberately has none; a privacy change. Rejected.

## Consequences
First HTTP routes over the F-017 and F-007 gateways; the backend constructs them (simulated tokens by `tokenFor`; no
on-behalf-of exchange exists, OI-F017-03, so sandbox needs F-017's gap closed first).
