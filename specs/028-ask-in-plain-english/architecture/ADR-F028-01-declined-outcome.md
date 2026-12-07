# ADR-F028-01: "Declined" is a fourth assistant reply kind, carried by the event `srih.declined`

**Status:** Proposed (G3). **Owner:** architect; security lead for the existence-leak argument. **Date:** 2026-12-06.

## Context

FS-ASK-07 says the assistant declines off-topic questions and opinions about people. F-028 FR-015 adds that a decline is the same words whether or not the named person exists or may be seen, and gives exactly one AI query entry recorded as declined. F-019's ask route returns six outcomes and none is "declined" (**Observed** `assistant-bff.openapi.yaml` 1.1.0; `answer-view.ts:9`). OI-09 and G2 condition 2 require an ADR and a G3 change request, with a contract test first. F-019 already handles one assistant refusal by an event: the change-request topic sends `srih.writeRefused`, and every other activity is dropped (ADR-F019-05).

## Decision

1. The real assistant's two decline topics (`decline-off-topic`, `decline-opinion`, in `assistant/hub-assistant.configuration.yaml`) send one event activity named `srih.declined`.
2. CON-11's `reply-reader.ts` maps it to a new reply kind `declined`. Order when more than one appears: `srih.writeRefused`, then `srih.declined`, then a message (A-04). Any text alongside the event is dropped.
3. The BFF answers `200 {outcome: "declined", requestId}` and nothing else. It writes one AI query entry: access log `outcome: refused`, `detail.aiOutcome: declined`; event `result: denied`, `step=declined`, `rows=0`. No permission alert.
4. The pane shows one fixed message, `MSG-DECLINED`, which covers both kinds of decline, never the assistant's own wording.
5. The assistant mock gains AST-12: a seed question of kind `off-topic` or `opinion` gives `srih.declined` for every user.
6. F-043's probe counts `declined` as "nothing given".

## Consequences

- The reply cannot reveal whether a named person exists or may be seen, because the hub never shows assistant text for a decline (FR-015; FS-ACC-04).
- The connector still reads no text to decide anything (F-019 CF-04).
- Four F-019 contract files and the probe change additively (CR-F028-01 to CR-F028-05). Callers that do not know `declined` must treat an unknown outcome as a non-answer: the only caller today is the pane (F-028) and the probe (changed here).
- Off-topic and opinion declines are not told apart on screen or in the log. **Assumption**: the spec's two scenario wordings are both met by one message that says both; telling them apart would need a reason field that adds nothing for the user.
- The real assistant's declining is proved only in the sandbox (FR-016; T-HAND-06 by a person, a named sandbox entry criterion). In simulated mode the mock declines by script.
- A client that does not know `declined`, or any later outcome, treats it as a non-answer (the pane shows `MSG-HUB-UNAVAILABLE`, never an answer). The 1.2.0 contract says so in the `outcome` description, so F-020, F-030 and F-034 are bound by it.
- A decline event is not a security alert: the entry's event is type `ai.query`, and F-008's `repeated_denials` rule counts only `access.denied` (checked, `contracts/declined-and-seed-changes.md` §6).
- **Residual risk (E09-28-03):** the hub has no control of its own against the real agent answering an opinion prompt as a sourced answer instead of declining. The hub's controls reduce but do not remove it: the AI label and sources on every answer, and no opinion field in the knowledge. T-HAND-06 is the check, and it is an entry criterion for any sandbox use (threat model R-28-01).

## Alternatives considered

- **Match the assistant's text** to spot a decline: fragile, language-dependent, and puts text parsing in the connector.
- **Show the assistant's own decline text**: may name or describe the person; breaks the word-for-word rule.
- **Reuse `write_refused`**: tells the user the wrong thing and mixes two log values.
- **A reason field (`off-topic` or `opinion`) on the reply**: not needed by any requirement; one more field that could vary.

## Sources

F-028 spec FR-015, FR-016, OI-09, A-04, Story 3; G2 approval condition 2 (`bd7740df8612`); F-019 ADR-F019-05; F-019 contract 1.1.0 (`1433c853b74f`); FS-ASK-07, FS-ACC-04 @ FS v1.5 (`40af607252ed`).
