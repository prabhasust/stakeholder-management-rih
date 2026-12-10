# Waiver WVR-F020-01 (draft, F13) - for a person to file under `governance/decisions/` if approved

**Needs input.** Drafted by the plan author. The agent does not file or approve it: `governance/decisions/**` is human-owned. The product owner, as security lead and owner of P6, chose option 1 of ADR-F020-05 (DEC-F020-02) on 10 Dec 2026 (about 11:50) and **files this waiver** under `governance/decisions/` (the approval line below stays for that person to complete).

- **Rule being waived:** Constitution 1.6.0 **P6**, the words "with create-only rights", for one table only: `srih_aisuggestion` (the AI Suggestion log), written by the listed service identity `ai-suggestion-log-writer`.
- **Why it can't be met now:** FR-015 needs a row per proposed value, with no outcome, as soon as the proposal is shown; FR-016 needs that row to record exactly one outcome later, and Q5 (assumed default at G2) needs its value and source text removed at dismissal. Each row is therefore written once more after it is created. A create-only writer cannot do this; a writer acting as the user would let the user change their own log (FR-017).
- **Risk and who carries it:** the writer could change a row's outcome wrongly, or empty a value, if the hub's code were wrong. Carried by the security lead (control owner) and the product owner (FS-AIG-04 completeness).
- **Compensating control:**
  - Records rule RS-24b allows exactly one update per row, only while `action` is `null`; it sets `action`, and may set `targetRecord`, and may empty `suggestedValue` and `sources` only together with `rejected`. Every other update is refused (409 `outcome_recorded`); delete is refused to everyone (RS-24c).
  - The writer is refused to user tokens and to every other table (RS-24a); it is never used to read a business record.
  - RS-24b: the writer may set `targetRecord` only to a record created by the same confirm (T-LOG-10).
  - RS-24e: every refused write by the writer raises an F-008 security event (T-LOG-11).
  - Every outcome update is in one change set per item and is checked by T-LOG-04 to T-LOG-07 (`test-strategy.md`).
  - In the real Dataverse: a server-side check (plug-in or column rule) that enforces RS-24b. **T-SBX-03 is a precondition before the first sandbox use of the writer**, enforced like the CON-11 conditions (`CON11_LOG_WRITER_CONTROL_VERIFIED`).
  - A row cannot be corrected, and no delete exists for anyone; this is reconciled with PA-02 before sandbox (open item OI-08, product owner).
- **Expiry date and exit plan:** expires **2027-03-31** (with WVR-001), or earlier if FS 5.2 or the constitution is amended to name the AI Suggestion log's single outcome update, or if the product owner changes FR-016 and Q5 so the log becomes create-only (ADR-F020-05 option 3).
- **Approved by:** _(name, role, date)_ - needs the owner of P6 (tech lead and architect, the constitution's G1 approvers; under WVR-001 the product owner).
