# plan gate feedback #1

Plan feedback 1 (coordinator agent, acting for the product owner under the delegation of 5 December 2026). This decides both blocking findings, every worth-fixing item and the decisions put to the approver in reviews/plan-review.md. Apply all of it in this round. Every choice keeps or strengthens a control; none adds a scope, service identity, data class or cost.

Blocking, decided (the reviewer's recommended fixes):
1. takeNotification: a per-subscription caller lookup, lookup(subscriptionRef) -> {clientState, optInState} | null, instead of one value per body. Each entry is checked on its own: entries that match and are opted in are accepted; the rest are refused and counted (refusedCount, one diagnostic per refused entry). Apply in outlook-ports.md, data-model §3.4, ADR-F017-03, research R-04, CON-03 §7 and architecture §10.4. Add T-SUB-02 cases: a two-subscription body with one match and one mismatch, and a body mixing opted_in and opted_out users. The mock posts a multi-entry body in at least one test. The connector stays stateless (spec feedback 1 decision 2).
2. Deletions and the privacy skip: a `removed` entry bypasses the marking skip and carries only eventRef and changeType, the same data a deleted notification already carries; every other entry with a missing or unknown marking is still skipped (fail closed). Record it as DEC-F017-21 (owner: security lead; recorded here as the coordinator's decision, for the security lead to confirm before G5). State it in data-model §3.2-3.3, CON-03 §3 and the plan. Add a deleted event to T-CHG-01, and a T-PRV-02 case: a removed entry is passed while an updated entry with a missing marking is skipped.

Worth fixing, decided:
3. Contracts not parsed (GTE-ARCH-03): the first task of the tasks stage parses all four files (outlook-mail-graph.openapi.yaml, outlook-calendar-graph.openapi.yaml, mail-seed.schema.json, calendar-seed.schema.json) with F-002's loadOpenApiContract or the schema validator, and fixes any error before other work.
4. Add a test for 410 SyncStateNotFound -> bad_data, ruleId delta_expired, nothing passed on (stubbed reply or a mock control that expires a token), and name a test for change_point_invalid.
5. readAttachment: state the request sequence in the port contract and CON-02 §3 (getMessage with $expand=attachments($select=...) first; refuse attached_item and link kinds before any getAttachment). Word T-ATT-02 as "no getAttachment request".
6. DEC-F017-19 attachment ceiling: the most restrictive option. readAttachment refuses content above a ceiling (refused, bad_data, nothing returned) and has a test. The value is labelled Proposal with its reason (no approved source gives one); the architect confirms or changes it before G5.
7. Correct the branch tip text in plan line 49 and research R-14 (T001 re-reads the base).

Decisions put to the approver:
8. OI-F017-01 spec heading: add it; G3 re-approves the spec.
9. OI-F017-02: stays with the catalogue owner as part of OI-09 (F-043 Story 3 scenario 3 loses its input), due before F-018's spec gate.
10. DEC-F017-13: the 20 seeded users with personaKey engager, 10 opted in and 10 not.
11. DEC-F017-20 delta token expired: nothing is passed on and the caller re-reads the window; the residual goes to the security lead to accept before G5.

Tasks stage, decided now: keep tasks to 40 or fewer, contract parse first, one change request per task. Anything else: apply the most restrictive option and record it as an assumption. Then rerun the self-check.
