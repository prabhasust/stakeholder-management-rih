# Research (Phase 0): AI capture (inbound) (F-020)

**Ready for review (G3).** Every `NEEDS CLARIFICATION` in the Technical Context is resolved below; the spec has none (G2 review pass 2: 0 markers). Each item: Decision, Rationale, Alternatives considered. Facts checked in this checkout are **Observed** (2026-12-10); vendor facts a person must check are **[Confirm]**.

## R-01 Where the proposal is kept

- **Decision**: in its AI Suggestion log rows, one per value (`action` null until close), plus a new optional column `aiProposal` (≤ 8,000, restricted) for the request state and pending confirm work (ADR-F020-01; `data-model.md` §2, §3).
- **Rationale**: F-018's `proposedSummaryAndFields` (4,000) can be full with 20 attachments (**Observed** `fit-to-column.ts`); FR-015 already needs a row per value holding the value; sentiment must be column-secured, which F-005's `by-target-field` class gives the row (**Observed** `mapping.ts:296`).
- **Alternatives**: the existing column (no room); a wide column (two copies, sentiment unsecured); a new table (second definition of `srih_aisuggestion`).

## R-02 When and how the assistant is asked

- **Decision**: a separate POST door called by the review screen after `openCaptureItem` returns; synchronous within CON-11's 28,000 ms budget; one request per item, guarded by an in-process lock and an If-Match claim on the item (ADR-F020-02).
- **Rationale**: Q3 (ask on first opening, in the user's session); FR-008 (never wait); NFR-SEC-A11 (no work without a user). F-019 made the same choice for questions (ADR-F019-03).
- **Alternatives**: inside the review (waits); a queue (keeps text, runs without the user).

## R-03 How CON-11 carries a capture request

- **Decision**: a new port operation `proposeCaptureFields`; one event activity `srih.captureProposalRequest` with the source content; one event `srih.captureProposal` back, projected onto a fixed schema and validated (ADR-F020-03).
- **Rationale**: F-019's port is closed to three operations (**Observed** `port.ts:59`); a structured event avoids parsing free text; F-019's drop rule (ADR-F019-05) extends naturally.
- **Alternatives**: `askQuestion` with text parsing (2,000-character limit; injection surface); a second connector (P3).
- **[Confirm]**: Copilot Studio can trigger a topic from an incoming event activity and reply with an event carrying a JSON value over the conversation interface `2022-03-01-preview`. Fallback: a message whose text is the JSON value, read by the same reader.

## R-04 Who writes the log

- **Decision**: **decided** (product owner as security lead and owner of P6, 10 Dec 2026, about 11:50; DEC-F020-02, option 1 of ADR-F020-05) - a listed service identity `ai-suggestion-log-writer`, create plus one outcome update, no delete, refused to user tokens (records rule RS-24), with waiver WVR-F020-01 (the product owner files it under `governance/decisions/`). Compensating controls: RS-24b target only from the same confirm; every refused write raises an F-008 security event; T-SBX-03 before the first sandbox use; a row cannot be corrected and no delete for anyone, reconciled with PA-02 before sandbox (OI-08).
- **Rationale**: FR-017 (no user may change a row), FR-016 and Q5 (one later update).
- **Alternatives**: as the user (user could change the log); create-only with outcome rows (breaks FR-016, Q5) - ADR-F020-05.

## R-05 Confirm with commitments and outcomes inside 60 writes

- **Decision**: two phases (ADR-F020-04): F-018's set (unchanged size; carries `aiProposal: confirming`), then one set per accepted commitment (≤ 29), then one outcome set (≤ 52), each idempotent, retried by `finishCaptureFollowUps`.
- **Rationale**: F-018's set already uses 60 (**Observed** F-018 data-model §9); F-018 plan feedback: do not raise the store limit.
- **Alternatives**: one set (too big, mixed identities); writes before the set (wrong on failure).

## R-06 Checks before showing

- **Decision**: PC-01 to PC-09 (`data-model.md` §6) as the user, at store time and at every view; F-006 `readOne` for records (one answer for hidden and missing); a not-known name shown only if it occurs in the source text (DEC-F020-08).
- **Rationale**: FR-005, FS-ACC-06, NFR-AI-05; F-019's source-check precedent (SCK rules, Decision PF1).
- **Alternatives**: trusting the assistant's trimming (FS-ACC-06 forbids).

## R-07 Outcomes and role source

- **Decision**: the server derives outcomes and role source from the stored rows and the request (AC-01 to AC-07).
- **Rationale**: FR-013, FR-016; a browser-claimed "AI confirmed" could be forged.
- **Alternatives**: client-sent role source (tamperable).

## R-08 Sentiment gate

- **Decision**: SM-01 to SM-05: default Off; Suggest in a simulation environment (profile `mode: simulated`, `environment` `developer` or `simulation`; **Observed** `ConnectorEnvironment`), where the administrator records the sign-off. Outside simulation, Suggest is refused in this build whatever is entered (422 `privacy_sign_off_required`, logged), until DEC-F020-16 is closed and a later feature defines the sign-off record (E09-02; plan feedback 2 item 1). No released-sign-off register is assumed.
- **Rationale**: Q4 (accepted at G2); FS-AIC-05.
- **Alternatives**: a feature switch in code (needs a release; FS-AIG-01 says without a release).

## R-09 Test data

- **Decision**: a generator module `ai-capture-cases.ts`; hard cases and traps (already on `SRC-` items, **Observed** `test-plants.ts`) made reachable as capture items; new cases `CAP-C37` to `CAP-C40`; answer key written first; mock seed built from the key with scripted differences; pack 2.16.0 → 2.17.0.
- **Rationale**: FR-033 to FR-038; SYN-SEED-01; P10 answer-key rule.
- **Alternatives**: hand-written fixtures (forbidden).

## R-10 Scoring

- **Decision**: `scripts/score-ai-capture.ts` (`npm run score:ai-capture`): reads the proposals the started system showed (through the door, per seeded user) and the answer key; reports the six SYN §10.3 measures against their **[Proposed]** targets; in simulated mode it proves the scoring only.
- **Rationale**: FR-039; SIM v1.5 §13 (a mock is never evidence of AI behaviour).
- **Alternatives**: scoring inside tests only (no report for the sandbox run).

## R-11 Screen

- **Decision**: reuse `AiLabel` and `AiUnavailableState` (with optional props, CR-F020-07), `Callout`, `StatusPill`, `Chip`; build `HighlightedText` (named for F-018 in §12.5, not built, **Observed**) and the feature components in `features/capture/ai/`.
- **Rationale**: P3, P21, design-system §13 rule 2.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/020-ai-capture-inbound/spec.md` | G2 + plan changes | see G3 pack §1 |
| `specs/018-capture/data-model.md` | F-018 | see G3 pack §1 |
| `specs/019-assistant-connector-and-ai/contracts/assistant-port.md` | 1.2.0 | see G3 pack §1 |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | see G3 pack §1 |
| `.specify/memory/constitution.md` | 1.6.0 | `b181f3125d7d` |
