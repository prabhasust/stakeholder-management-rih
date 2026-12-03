# Spec changes made while resolving the requirements checklist and plan feedback 1

**Needs re-approval at this gate (G3).** `spec.md` was G2-approved at `1edfa82b8ac9`. Plan feedback 1 (`review/plan-feedback-1.md`, product owner, 2026-12-03) decided three points that the G2 text did not state. Each is one added sentence, marked **Decision** with the source, in the requirement it belongs to. Nothing else in `spec.md` changed. The new hash of `spec.md` is in the G3 pack.

| # | Requirement | Added | Decided by | Checklist item | Plan and test |
|---|---|---|---|---|---|
| 1 | FR-012 | A change that would leave no directory group mapped to the hub administrator role MUST be refused, so the hub cannot lock out every administrator | Plan feedback 1, item 5 | CHK025 | AM-08; T-SET-07 |
| 2 | FR-031 | (a) A change of the hidden-field list or the ring-fenced scope list that would widen the acting administrator's own access through another role they hold MUST be refused; a second administrator makes it. (b) The one exception to FR-031 is a repair under FR-028 while the settings cannot be read, and then only two changes: restore the last saved valid version, or map the repair administrator group to the hub administrator role; every repair is logged `access.repair` and raises a security event | Plan feedback 1, items 7 and 3 | CHK031, CHK024 | AM-09, AM-16; T-SET-08, T-FC-03, T-FC-04 |
| 3 | FR-017 | A read logged only because of a ring-fenced scope or an opinion field, with no `sensitive` or `restricted` record in the reply, may be answered while its entry waits in a bounded queue; a full queue, or a `sensitive` or `restricted` record in the reply, means the read does not complete | Plan feedback 1, item 11 | none (new in feedback) | AM-14; T-LOG-12, T-LOG-13 |

**Reviewer note on rows 2(b) and 3.** Plan feedback 1 decides these behaviours but does not say they need a spec line, and only item 5 names one. Without a line, FR-031 ("MUST be refused") would conflict with the repair exception and FR-017 ("the action MUST NOT complete") would conflict with the queue, and the order of authority puts the spec above the plan. They are therefore added here and listed for re-approval. If the product owner would rather keep them as plan-only decisions, remove the two sentences and the conflict becomes a G02 stop.

**Not changed in the spec (plan or contract only):** items 1, 2, 4, 6, 8, 9, 10, 12, 13 and 14 of the feedback. FR-009 already says a user MUST receive a record only if cleared to its level (item 1 is a plan fix); FR-015 already says every refused request is logged (item 2); FR-018 already says "every entry" (item 4); the others are plan, contract or residual-risk decisions.

Earlier readings that the plan settled without editing the spec stay in `plan.md` ("Checklist resolutions").
