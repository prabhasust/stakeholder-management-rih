# plan gate feedback #1

Plan feedback 1 for F-028 (coordinator agent under DLG-001, 6 Dec 2026). The plan review (E02/E03) found 0 blocking. The coordinator ran the reviews the plan requires before G3. They are saved in `governance/packs/028-ask-in-plain-english/reviews/`:
- E09: 0 high, 5 medium.
- E12: 0 high, 2 medium.
- E04/E07/E14: E14 has 1 high. The E07 manifest diff is empty (Observed, coordinator).

Apply everything below in this round. Where a choice was open, the stricter option is taken.

From the plan review:
1. DEC-F028-05: **closing the pane clears the exchanges** (`resetAskPane()`). This is the stricter reading of FR-008.
2. DEC-F028-07: name a **proposed carrier for seven-year retention of AI query entries: F-036** (audit), owned by the security lead. Until then the entry is not claimed "satisfied" anywhere.
3. Threat model B6: add a row: the web app refuses to be framed by anything but the Teams host (frame-ancestors). Cite F-010's control if it already exists, or add a test.
4. Check with F-008's rules that `denied` plus `step=declined` does not feed a repeated-denial alert. Record the result. Change no F-008 rule here.
5. Contract: describe `[]` in the suggestions response as "setting unreadable", not "configured empty".

From E14 (high) and E04:
6. E14-1: add a pilot column. Put 500 / 3,000 / 10,000 AI questions a month (nfr-spec §3.1, [Proposed]) against LIC-004. Leave the unit cost as `<...>`. Raise one question for the cost owner: how questions convert to messages or credits (OI-05, DEC-F028-09). Show build-stage zero apart from the run estimate. Also E14-2 (LIC-003 and NFR-CAP-01), E14-3 (split core from client-specific), E14-4 (LIC-012 line), E14-5 (FO-06 tags). Invent no price.
7. E04-1 to E04-5: add an NFR-DAT-10 row (interim option A, carrier per OI-01), owner and gate columns, the NFR-AI-08 baseline measure, the OI-02 location citation, and an NFR-INT-02 row with test-strategy.md in Sources.

From E09:
8. E09-28-01: `knowledge.modelGeneralKnowledge: const false`, with the vendor name marked [Confirm]. Put it in T-CONF-01, T-HAND-07 and the CON-11 §12 checklist.
9. E09-28-02: `model {provider: const "Microsoft", name, processingLocation, recordedBy}` in the schema and T-HAND-07.
10. E09-28-03: state the residual risk (an opinion arriving as a sourced answer) in the threat model and CON-11 §10. Make T-HAND-06 a named sandbox entry criterion, with reworded opinion prompts and the person-fact question.
11. E09-28-04: the generator places at least one injection trap in a confirmed record's visible text that a question cites. T-PACK-02 requires at least one in `sys-006`.
12. E09-28-05: add platform transcripts as a surface in D14 §1. Raise a [Confirm] item for the compliance owner: does the reader's scope and clearance apply? The interim is the stricter one: the reader also needs the scope and clearance of the record.
13. E09-28-06 to 09: T-CONF-01 checks the required instructions in the text; T-HAND-05 states its pass criterion (at least 90%, 0 invented sources, at least 60 questions); list the allowed system topics with escalation and hand-off off; the ADR cites T-HAND-06 and FR-016. Record the real agent's timing as a residual risk.

From E12:
14. E12-M1: add a T-DECL case. Under `duplicate`, a declined question gives one reply, one access-log entry and one outbox event. Add the §7 row.
15. E12-M2 and L2: bring F-019's connector specification, mock specification and `mocks/assistant/SPEC.md`, plus `mocks/assistant/server.ts`, under CR-F028-02 and CR-F028-03. State the order: token → fault → planted → AST-12 → AST-03 → duplicate.
16. E12-L1: correct the section numbers. E12-A1: in the 1.2.0 `outcome` description, say clients treat an unknown outcome as a non-answer.

Pack version (coordinator decision for every feature in flight): F-050 merges next and takes 2.9.0. **F-028 takes the next free version at its rebase** (2.10.0 if F-050 has merged). Re-read the base at the first generator task. Write DEC-F028-01 that way.

Keep within 40 tasks at the tasks stage. Then stop at the plan gate.
