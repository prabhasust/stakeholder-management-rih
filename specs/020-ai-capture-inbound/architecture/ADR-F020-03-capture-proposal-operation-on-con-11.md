# ADR-F020-03 — One new CON-11 operation, `proposeCaptureFields`, over the same conversation interface

- **Status:** proposed (the architect accepts at G3; vendor facts marked [Confirm] are checked by a person before the first sandbox run). Date 2026-12-10.
- **Requirements driving it:** FR-001, FR-003, FR-004, FR-026, FR-027, FR-029, FR-030, FR-031; spec OI-01; D7; SIM-CON-08, SIM-MCK-05, SIM-MCK-09, SIM-MCK-10, SIM-MCK-12; P3, P18.
- **Context:** F-019's CON-11 offers only `askQuestion` and sends "never a field taken from a hub record" (F-019 FR-002, FR-015; **Observed** `ASSISTANT_OPERATIONS`). Capture needs to send one item's source content (read live as the user from Outlook; not a hub record) and receive structured values.
- **Options considered:**
  1. **Reuse `askQuestion`, putting the source in the question text and parsing an answer.** The 2,000-character question limit, a free-text answer to parse (an injection surface), and citations that do not fit. Rejected.
  2. **A second connector for capture.** A second way to reach SYS-009 (P3; F-019 names `connectors/assistant/` as the only way). Rejected.
  3. **A new operation on CON-11 (chosen):** one event activity `srih.captureProposalRequest` carrying the source content, answered by one event `srih.captureProposal` whose value is validated against a fixed schema after projection; every other activity dropped. Same identity rule, retry and breaker rules, data-class filter (map read from the schema's `x-data-class`), sandbox conditions and live refusal as `askQuestion`.
- **Decision:** option 3, through CR-F020-02 (port 1.3.0, vendor contract, mock AST-13 and seed). **[Confirm]** that a Copilot Studio agent topic can be triggered by an incoming event activity and reply with an event activity carrying a JSON value over the same conversation interface (`2022-03-01-preview`); if not, the fallback is a message reply whose text is the JSON value, read by the same projection and schema (a change to `capture-proposal-reader.ts` only).
- **Consequences:** security - the source body (restricted) reaches SYS-009 only for an email or meeting the user opened, never a note (Q2), never an attachment (P-12); data - the request carries no hub record; cost - one assistant call per item opened for the first time (cost model); lock-in - Copilot Studio's conversation interface, as F-019.
- **Reversal:** remove the operation (port back to 1.2.0); the proposal door answers `not_available`.
- **Sources:** F-019 `contracts/assistant-port.md` 1.2.0, ADR-F019-01, ADR-F019-05; integration catalogue 2.7.0 SYS-009.
