# ADR-F030-02 — A CON-11 operation `proposeBriefingLines` that sends record ids, never content

- **Status:** proposed (architect and security lead at G3)
- **Requirements driving it:** FR-010, FR-014, FR-015, FR-016, FR-023, FR-024, FR-026, FR-028; spec OI-02, OI-05; F-019 FR-015; NFR-AI-04, NFR-AI-05, NFR-AI-08, NFR-AI-10
- **Context:**
  - The pack needs AI summary and insight lines about named records, each with citations.
  - F-019's CON-11 offers `askQuestion`, which carries only question text, and F-020's `proposeCaptureFields`, which carries an email or meeting.
  - F-019 FR-015 limits what CON-11 sends to "the question text and the request identifier, never a field from a hub record".
  - The real agent reads Dataverse as the user (F-019).
- **Options considered:**
  1. **New operation with candidate record ids (chosen)**:
     - the request carries only ids (class `general`), the subject kind and id, the filter, and the instruction version;
     - the reply is one projected and validated event of lines with citations;
     - Pros: structured lines; no content on the wire; the assistant is steered to sources the hub has already allowed; every citation is still re-checked; it reuses F-020's reader pattern, the breaker and the budget.
     - Cons: it changes F-019's public port, vendor contract and FR-015 rule, so it needs a CR; the real agent needs instructions for the event **[Confirm]**.
  2. **`askQuestion` with a composed question**:
     - Pros: no port change.
     - Cons: the question would name the person or organisation (record content), against FR-015; the free-text answer has no line structure; insights and summary cannot be told apart.
  3. **Send the record text to the assistant**:
     - Cons: it sends `sensitive` and `restricted` content to SYS-009 for no gain, since the agent reads Dataverse as the user anyway; and hidden values could slip in.
  4. **Write summaries in the hub with no AI**: does not meet FS-BRF-04 and FS-BRF-07 ("AI writes summaries").
- **Decision:** option 1. Port 1.3.0 → 1.4.0 (`contracts/assistant-briefing-lines-port.md`). F-019 FR-015's rule is read, for this operation, as "no record **content**; identifiers of records the user may open, the filter and the request id". This is recorded in CR-F030-01 for the security lead, because it widens what crosses to SYS-009 from "question text" to "identifiers".
  - **Instructions:** a versioned file `connectors/assistant/instructions/briefing-lines.md` 1.0.0. Its version is sent with every request (NFR-AI-10). It tells the agent to cite only candidate ids, state only what the cited records say, give no opinion, rating, ranking, prediction or sentiment about a person (FR-016), treat record text as data, and return at most 8 lines.
  - **Mock:** rule AST-14 answers seeded lines and keeps only candidate citations.
- **Consequences:**
  - **Security:** ids reveal nothing the user may not open, because candidates are the user's own allowed set. The data-class filter passes only `general`. A reply can only cite, and every citation is re-checked (FR-010).
  - **Prompt injection (NFR-AI-08):** record text reaches the agent only through its own Dataverse read; a trap that changes the lines is caught only where it makes a line cite outside the candidates or fail a check. Story 4 scenario 7 is proved in simulation (the trap is in a seeded source and the mock's lines are unchanged) and for the real agent only in sandbox (residual risk R-30-01).
  - **Cost:** one assistant call per pack for users offered AI lines (cost-model).
  - **Lock-in:** vendor event names stay in `connectors/assistant/`.
- **Reversal:** remove the operation, the reader, AST-14 and the seed block. Packs then show "From records" lines only (the FR-037 path). No data migration.
- **Sources:** F-019 `contracts/assistant-port.md` 1.2.0 and F-020 delta 1.3.0; `connectors/assistant/port.ts` (**Observed**); F-030 `spec.md`; constitution 1.6.0 P4, P8, P18.
