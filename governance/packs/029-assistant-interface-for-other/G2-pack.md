Ready for review

# G2 pack — F-029 Assistant interface for other assistants — prepared by agent for human review

Addressed to the product owner (also security lead and, under waiver WVR-001, compliance owner). Revision 3, 2026-12-08, after spec gate pass 2 was not approved.

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/029-assistant-interface-for-other/spec.md` | `0e69d7cda069ee1249f85571c913921cf4d28fd423f0c2949b6947a2b2b94e5f` |
| `specs/029-assistant-interface-for-other/checklists/requirements.md` | `3571d19b6278f983b2bf81b6a3105b06ef37151a70b90344a8d3cd84371957af` |
| `specs/029-assistant-interface-for-other/clarifications-pending.md` | `4d033b6e5b54e97397aecc7de67bd7141bba8c7a9b53490e8d2763bb2ecb0318` |
| `.specify/feature.json` | `a95a355f882abee6c1a93224099c6db58d9fcba85cdb7274dbef21340602b7c8` |

Hashes from `check_gate.py --hash`, taken after the last edit to each file (**Observed**).

## 2. Summary in five lines

- F-029 adds the hub's **assistant interface for other assistants (CON-18)**: an approved assistant asks on the signed-in user's behalf, through F-019's checked path, read-only (30 FRs, 4 NFRs, 13 success criteria).
- It sends a reply only when everything in it is `general` or `sensitive`; anything else is a fixed "ask in the hub" message, so **IT-16 parity holds only for those answers** (decided).
- Only the mock's identities are approved callers; Microsoft 365 Copilot is not listed, and the list cannot be changed at run time (decided).
- An assistant client's token now works on the interface only; every other hub route refuses and logs it.
- Each record type has one fixed class; any type not listed is `restricted`. The name check reads only people the asking user may open, as that user, so it cannot reveal a hidden person (decided, SF2). Story 2 now has 14 scenarios.
- **Please look at two assumed readings (section 5), Q6 first.**

## 3. Trace coverage

**Inferred** (read while writing, not by script): the spec's coverage table gives each claimed ID a status with its requirement, or a reason.

| Status | IDs added or changed since revision 1 |
|---|---|
| Covered | SIM-CON-01 to 04, 06 to 10; SIM-MCK-04, 05, 06, 08, 10 to 18; IT-41, 42, 47 to 49, 101, 102; SYN-EXT-01 to 04; NFR-INT-12, 13; NFR-SEC-L03 |
| Partial | FS-ASK-05 and IT-16 (approved classes only; Copilot not yet a caller); IT-40, SIM-MCK-01, 09 |
| Blocking rule only | NFR-AI-09; NFR-INT-12 certification |
| Not applicable, with reason | SIM-CON-05; SIM-MCK-02, 03, 07; SIM-M365-02, 03; IT-43 to 46; SYN-EXT-05 |
| Deferred | SIM-M365-01, 06 (sandbox); NFR-PERF-05 (end-to-end pass before F-036) |

## 4. Review results

- Pass 1 review: 6 blocking findings, fixed. Pass 2 review (`reviews/spec-review.md`): 2 blocking (B2, B7) and 4 "worth fixing". Your feedback (`review/spec-feedback-2.md`) is applied in full. **Not run**: a third independent review.
- **Not run**: a second independent review; the traceability script.
- **Observed**: `check_gate.py --baseline` passed on 2026-12-08.
- **Observed**: `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 9 "(assumed - pending review)" mentions (the label definition, the Clarifications introduction, and the places where Q6 and Q8 are applied); `clarifications-pending.md` ends `assumed=2 open=0`.
- **Observed**: pack 2.10.0 places its canaries in restricted or retail-facing items; one extra marker sits on a `sensitive` hub-wide risk.
- **Observed**: no WVR-PERF-01 record is in `governance/` or `docs/`; the spec says "record pending".

## 5. Assumptions and open questions

| Question | Default applied | Why | What changes if another option is picked |
|---|---|---|---|
| Q6 F-019's `restricted` labels against "never lower a class" | Labels unchanged as what a field may hold; FR-007 works out what a reply does hold. **This is less restrictive than your literal words** | Read literally, no answer is ever delivered, against your B1 and B6 | Labels as a floor: every answer becomes "ask in the hub"; the fully-answered counts, SC-002 and Story 1 scenarios 1 and 2 go |
| Q8 Minimum counts and deliverable canaries | FR-017's counts; extra "delivery markers" in `general` and `sensitive` items; the 40 canaries unchanged | SYN §9.6 puts canaries only where they can never be delivered | Counts change FR-017 and SC-009 |

| Item | Owner | Due |
|---|---|---|
| OI-01 **Closed, decided** (option A); B or C open to the catalogue owner | Catalogue owner | None |
| OI-02 How Microsoft 365 Copilot reaches the interface as the user | UST architecture, security lead | Before sandbox |
| OI-03 NFR-AI-11, NFR-AI-12 and E09 for each assistant | Product owner | Before sandbox |
| OI-04 What the other assistant keeps; REG-006 | Compliance owner | Before sandbox |
| OI-05 ADR and change request: new interface, entry field and outcome, token refusal on other routes | Tech lead, architect | G3 |
| OI-06 FS O20 local agents' wider use | Product owner with client | Before client release |
| OI-07 Glossary terms | Term owners | Before G7 |
| OI-08 Stated limit of the name check (full and alternative names of people the user may open only) | Tech lead, compliance owner | G3 |
| WVR-PERF-01 record to be placed | Product owner | Before F-036 |

## 6. Changes since last approval

No earlier approval. Since revision 1: Q1 to Q5, A-01 to A-05 and P-01 recorded as decided; reply class rule written (FR-007); approved list narrowed (FR-010); FR-023 to FR-030 added; question set make-up tightened (FR-017); `review/impact.md` added; the G02 draft marked decided.

Since revision 2 (pass 2): FR-007 gives each record type a fixed class and the name check reads only people the user may open, as that user (Q7 decided, SF2); Story 2 scenarios 4, 8, 10, 11 changed and scenario 14 added; FR-017, SC-002, the SYS-006 row, OI-08 and the data table updated; per-client 429 exception in FR-015, Story 5 scenario 3 and SC-007; hub-client list in FR-023; Q3 row corrected; `review/impact.md` extended.

## 7. Agent self-check

- Followed `prompts/apply-feedback.md` and the specify and clarify list of `prompts/author-self-check.md`. No human-owned file edited. The author made no commit; a snapshot commit `6e0b2f4` ("wip(F-029): snapshot at 09:31 (builder running)") appeared on the branch during the run and holds the feature files (**Observed**).
- FR-023 refuses any client other than the hub's own, which is wider than "assistant client" by name: an unlisted assistant could otherwise use the other routes.
- No stop events. INJECTION-SUSPECT: none.

## 8. Recommendation (agent's, not a decision)

Approve G2 if Q6 and Q8 are acceptable. Expect limited usefulness under option A: answers that cite meetings or name people, the six-week question among them, go back as "ask in the hub" until the catalogue owner takes up option B.

Waiting for human decision on G2.
