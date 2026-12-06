# plan gate feedback #1

Plan feedback 1 (coordinator agent under DLG-001 and the product owner's batch instruction of 5 Dec 2026). This decides the blocking finding and every worth-fixing item in reviews/plan-review.md. Apply all of it in this round.

Blocking, decided: option (a), the fail-closed side. DEC-F019-05 stands: a source not found as the user (record or document, deleted or hidden, since F-006 answers both the same and telling them apart would reveal hidden records) is withheld as `denied` and raises the AI permission test failure alert. Change spec.md to match and list each change in checklists/spec-changes.md for re-approval at this gate: FR-004, the edge case "A source that was deleted or archived", Story 2 scenario 6, SC-012 and A-12. An archived record that the user may still open stays `withheld_unapproved_source` with no alert. Update T-SCK-03 and SC-012's mapping, including the deleted-record case. Record it as a decision owned by the security lead (recorded by the coordinator, confirmed before G5).

Worth fixing, decided:
1. Assistant 401/403 (expired on-behalf-of token, or the user may not invoke the agent): the BFF answers 200 with aiOutcome `ai_unavailable`, never a hub 401/403; the AI query entry records ai_unavailable. Add the §1 row, S1 failure path, contract text and a T-FLT test.
2. FR-007 / SC-010: a named decision. No AI query entry is written for a request refused before a valid question exists (no token 401, no hub role 403, BFF rate limit 429); F-006's refusal entry covers it. SC-010's test targets questions that pass sign-in and role checks.
3. AnswerSource: add the allOf/if/then rule so kind record requires table and recordId, and kind document requires driveId and itemId.
4. Add `title` to data-model §6 as the non-hidden display name (keep it in the schema).
5. FILTER-013: the marker is held on the plant; add the plant shape change (field, marker) to CR-F019-03.
6. threat-model B2: add a STRIDE row for the on-behalf-of exchange (audience, token cache lifetime and place, the BFF's confidential-client credential) with its control and a sandbox-only check named for a person.
7. Constitution Check P6: add GTE-SEC-03 with this plan's threat model as the evidence.
8. E09 (OWASP LLM review) and E12 (connector specification review): the coordinator runs both independent reviews on the revised plan before approving G3; nothing for the author to do except leave the governance flag as it is.

Tasks stage, decided now: 40 tasks or fewer; no task edits spec.md after this gate (spec wording changes go to implementation-notes.md for re-approval at G5). Anything else: apply the most restrictive option and record it as an assumption. Then rerun the self-check.
