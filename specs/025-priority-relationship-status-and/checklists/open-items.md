# Open items at plan stage — F-025 Priority, relationship status and heat map

Items no approved source decides. Each open one has options, a recommendation, an owner and the gate by which it is
decided; none is marked as satisfied. Full context: `plan.md` "Decisions and waivers".

## Open

| ID | Question | Options | Recommendation | Owner | Decided by |
|---|---|---|---|---|---|
| DEC-F025-01 | Approve CR-F025-01 (F-006: create on assessments only for current owners; no edit or delete for any role; surfaces) and CR-F025-02 (RS-22)? | approve; reject (F-006 keeps today's rights, which let a Relationship Owner create any assessment and an S&E Lead delete one) | Approve | product owner (F-006); architect (F-005); security lead | G3 |
| DEC-F025-02 | FR-002 required fields | status and four scores required, sentiment and comment optional (spec proposal); all required | As the spec proposes | product owner | G3 |
| DEC-F025-03 | Approve CR-F025-03 (F-014 list chip and filter, page parts, two tests)? | approve; reject (relationship status not on the list or pages; FR-017, FR-018 unmet) | Approve | product owner | G3 |
| DEC-F025-04 | Approve CR-F025-04, -05, -06, -07? | approve each; reject each | Approve; CR-F025-06's patterns before tasks | product owner | G3 (CR-F025-06 by G4) |
| DEC-F025-05 | Settings shape | reuse `stale.days` + two new rows; one combined new row | Reuse (P3) | product owner | G3 |
| DEC-F025-06 | A non-holder's list, map and heat map | 200 with `assessmentAccess: false`; 403 per view | 200 (no security-event noise; nothing derived returned either way) | security lead | G3 |
| DEC-F025-07 | Orders: priority ties; needs attention | ties by name then id; needs attention owned first then name; other orders | As proposed (never by status, so nothing leaks) | product owner | G3 |
| DEC-F025-08 | Map shared point | size by highest urgency, marker of the first member + "and N more", 20 members; size by count; jitter | As proposed | product owner | G3 |
| DEC-F025-09 | Message wording UI-06 | accept; amend | Accept | product owner | G3 |
| DEC-F025-10 | SYN 9.4's exact 4 if earlier items already make other stakeholders stale | (a) 4 over F-025's stakeholders, key records the whole-pack number; (b) the Pilot pack carries SYN 9.4 | (a) | product owner (synthetic-data owner) | when TS-36 first runs, before G5 |
| DEC-F025-11 | Pack version | next free minor at rebase; a fixed number | Next free (as DEC-F023-07) | synthetic-data owner | G3 |
| OI-F025-01 | D12: Q2, Q3, the four places 1-to-5 values show, REG-004 | confirm the interims; widen (with D12 reasons) | Confirm the interims | compliance owner | before G7 at the latest; interims stand |
| OI-F025-02 | Store role and column security for assessments in sandbox | confirm; raise a CR for the store role | Confirm | architect; security lead; a person | first sandbox run |
| OI-F025-03 | D14 confirmation | confirm; require changes | Confirm. Interim as F-023's | compliance owner; security lead | before G7 |
| OI-F025-04 | Scatter and count-grid patterns into `design/design-system.md` | accept CR-F025-06 text; amend | Accept | product owner | before the tasks are approved (G4) |
| OI-F025-05 | E09 writing-audit check | provision at G3, text at G5; hold G3 | Provision now, text at G5 | reviewer | G3 and G5 |
| OI-F025-06 | Load data beyond the 1,000-row cap | F-036 adds a store-side view; raises caps | Decide at F-036 | F-036 owner | F-036 G3 |
| OI-F025-07 | Proposed glossary terms | accept; amend | Accept | glossary owner | G7 batch |
| OI-F025-08 | `priorityScore` column no view uses | keep; remove (schema change) | Keep until F-036 | F-005 owner | later |
| OI-F025-09 | P-01: client weights and thresholds | client supplies; product defaults | Client supplies | product owner | before F-036 |
| OI-F025-10 | P-02: carrier of NFR-PRV-05 | name a feature; leave | Name one | product owner | before G7 |
| OI-F025-11 | F-027 reuses `relationship-status.ts` and `needs-attention.ts` | carry at F-027 G3; F-027 reads assessments itself | Carry | product owner (F-027) | F-027 G3 |

## Decided

| ID | Decision | By |
|---|---|---|
| DEC-F025-12 | WVR-PERF-01 applies: quick speed checks here, 95% measure at the end-to-end pass | product owner (waiver approved 9 Dec 2026) |
| Q1 to Q5 | Option A each, as the spec applies them | G2 approval, 9 Dec 2026 (coordinator under DLG-001); Q2 and Q3 stay open for the compliance owner as OI-F025-01 |
