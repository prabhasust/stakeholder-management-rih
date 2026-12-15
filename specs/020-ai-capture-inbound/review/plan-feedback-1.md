# plan gate feedback #1

G3 (plan) returned for one revision for F-020 by the coordinator agent (claude-coordinator), product owner delegate under DLG-001, 10 Dec 2026. Review pass 1 had 0 blocking; the independent E09 and E12 reviews passed with conditions.

Decided by the product owner as security lead and owner of P6 in chat on 10 Dec 2026, about 11:50: DEC-F020-02 option 1 of ADR-F020-05, with waiver WVR-F020-01 (the product owner files it under governance/decisions). Record both as decided, with these compensating controls added from the E09 review:
1. RS-24b: the writer may set targetRecord only to a record created by the same confirm; add a test.
2. Every refused write by the writer raises an F-008 security event; add a test.
3. T-SBX-03 (real store control for the single update) is a precondition before the first sandbox use of the writer, enforced like the CON-11 conditions.
4. Note that a row cannot be corrected, and that no delete for anyone must be reconciled with PA-02 before sandbox (open item, product owner).

Also fix (E09 and E12):
5. E09-01: connector-specification-update.md section 12 and T-SBX-02 check web search off and knowledge sources limited to approved hub sources (NFR-AI-04).
6. E09-02: Suggest for sentiment outside simulation is refused until DEC-F020-16 is closed, and the sign-off reference is checked against a released sign-off record, not any typed text.
7. E09-03: the NFR-AI-12 approval is a precondition for sandbox.
8. E09-05: add PA-01 to PA-03 to the decisions table with an owner and a gate; E09-04: E09 runs again at G5 on the instruction file content.
9. E12-02: if the ADR-F020-03 fallback (message reply carrying JSON) is ever used, it needs a new ADR and E09 and E12 again.
10. E12-03: threat reference A-08 to A-05; E12-04: add the token exchange failure and 401 path to sequence S1.

E12-01 (contract lint): Spectral is not installed in the repository. The coordinator accepts the deferral: the first implement task parses and lints every contract (TS-01) and checks a data class on every scalar (E12-05), before any door is built.
