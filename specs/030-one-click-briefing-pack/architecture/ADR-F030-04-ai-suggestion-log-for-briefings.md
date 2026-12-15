# ADR-F030-04 — AI Suggestion log entries for briefing lines, through F-020's log writer, create only

- **Status:** **open, not accepted.** It departs from the approved FR-012 and rests on DEC-F030-03 / G02-A (`../review/G02-plan-conflicts.md`), which is reported to the owner and not decided in this plan. The coordinator's ruling (DLG-001, most restrictive) was to make the design follow FR-012 if it can. It cannot without overriding higher authority (see "Why the design cannot follow FR-012" in the G02 report). The security lead, as owner of ADR-F020-05, and the product owner (spec wording) decide.
- **Requirements driving it:** FR-010, FR-012, FR-033; FS-AIG-04; Decision SF1-F030 B4; Decision SF2-F030 N1; spec OI-11, A-15, A-17
- **Context:**
  - FR-012 says each AI line action gives one AI Suggestion log entry targeting the subject record, holding references and no AI text, "written as the signed-in user under their create right, which needs the schema change of OI-11 for an Engager".
  - **Observed** since the spec was written: F-020 decided (ADR-F020-05, DEC-F020-02) that a user token never writes `srih_aisuggestion`. The listed service identity `ai-suggestion-log-writer` writes it through `AiLogWriterPort.createAiSuggestionRows`.
  - The records mock's rule RS-28a creates rows only for `capture-item:<id>` and role rows `interaction:<id>`, copying the target's scope and sensitivity.
  - The real-store control is verified before sandbox (T-SBX-03).
- **Options considered:**
  1. **F-020's writer, create only, with briefing targets added (chosen as interim)**:
     - RS-28a gains the targets `person:<id>`, `organisation:<id>` and `issue:<id>`, with field `briefing-pack.body`, an empty `suggestedValue`, and `action` set at create;
     - rows are never updated;
     - the BFF writes only after F-006 has allowed the user's create grant (`roleStep`) and after the N1 log rule.
     - Pros: no user write path to the log; no schema change (OI-11 not needed); P6's create-only rule is met, so no waiver is needed (F-020's WVR-F020-01 covers updates, which are not used); the scope and level come from the target (B4).
     - Cons: it departs from FR-012's words "written as the signed-in user"; the spec needs a wording change at its next edit.
  2. **A user-token write path, as FR-012 reads**:
     - Cons: it reverses F-020's security control; it needs `responsiblePerson` on `srih_aisuggestion` (a schema change); users could write or suppress log rows directly in the store; an Engager's `own` create grant cannot cover a row with no owner until the schema change.
  3. **No log for briefing lines:** breaks FS-AIG-04 and SC-006.
- **Decision (interim only, pending G02-A; not accepted):** option 1 is what the rest of the plan is built on, because it is the only reading the merged code and the constitution allow. It keeps FR-012's other words: the entry is attributed to the signed-in user (`user` column), is checked against that user's create right first, holds references and no AI text, and gives anyone no new right. The spec's FR-012 condition "MUST NOT give anyone a new right" holds, because the user gains no right on the table and the service identity gains only new target kinds on a table it already writes.
- **Consequences:**
  - **Security:** a forged log row would need the service identity. A refused write raises the F-008 event (RS-24b pattern). The N1 rule runs before any write, so no row holds a source id more restricted than its target.
  - **Data:** the row's class is `general`, references only. **It is `general` only because the N1 rule (`isNoMoreRestricted`, data-model §7 check 4) has already been applied to the `sources` references.** Each reference is a `table:id` of a record that may be more restricted than the target; the N1 rule is what stops the row naming a record above its own scope and level. If N1 is dropped or run after the write, the row's `general` class is wrong. N1 must not be dropped, and must run before any row is written.
  - **Run:** one row per line action. A pack with 8 AI lines and 8 actions gives 16 rows.
  - **Cost:** none.
- **Reversal:** remove the briefing target kinds from RS-28a and the real-store control, and the BFF writer call. Briefing AI lines then cannot be shown (FR-012: no entry, no line).
- **Sources:** F-020 `plan.md` DEC-F020-02, ADR-F020-05 (merged); `mocks/record-store/ai-suggestion-log-rule.ts:103-119`, `connectors/record-store/port.ts:130,158` (**Observed**); `packages/canonical-model/schemas/ai-suggestion.schema.json` (**Observed**); constitution 1.6.0 P6.
