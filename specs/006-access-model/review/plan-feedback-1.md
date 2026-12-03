# plan gate feedback #1

Plan feedback 1 (product owner, also security lead, tech lead and compliance owner under WVR-001). Not approved: four blocking findings. Every decision is made below. Settle each open item, tick the 14 checklist items with the decision they rest on, and refresh the G3 pack.

Blocking, decided:
1. hub-wide records (FR-009): the clearance test applies to every scope, hub-wide included, exactly as F-005 RS-09 canUserSee does. Fix data-model.md section 6 and add canaries: a sensitive and a restricted hub-wide record are refused to a role holder without the clearance.
2. Refusals by users with no role (CHK001, FR-015, Story 1 scenario 10): the backend service identity writes every access-log entry, refusals included, as append-only create (no update, no delete). Logging never depends on the caller's rights. Fix plan step 3, data-model sections 8 and 10 (RS-15), and test that the no_hub_group account's refusal is logged and its receipt carries role no_role.
3. Repair (FR-028, AM-09, R-09): self-grant stays refused, with one narrow exception in repair mode only (settings unreadable, token in the repair administrator group). The repair may only restore the last saved valid version of the settings, or map the repair group to hub_administrator. Nothing else. Every repair writes access.repair and raises a security event that F-008's single-event rule alerts on. Test that both allowed repairs succeed, and that any other change in repair mode is refused.
4. Every entry is held (CHK002, FR-018): take option B. A request over 100 ids is split into linked entries so every id is held. The export pages with a continuation token. 10,000 is the page size, not a cap that drops entries. Update the map row, the contract and the tests.

Open items, decided:
5. CHK025: AM-08 refuses a change that leaves no group mapped to hub_administrator. Add the spec line, record it in checklists/spec-changes.md (re-approved at this gate) and test it.
6. CHK010: GET /api/v1/access/settings stays administrator-only. The browser never receives mapping rows; only the BFF reads them to decide. Say so in data-model section 3 and test the 403.
7. CHK031: a change to access.hiddenFields or access.ringFencedScopes that would widen the acting administrator's own access through another role they hold is refused under AM-09. A second administrator must make it. Test it.
8. CHK035: record it as a named residual risk in threat-model section 5. Owner: F-007, whose cross-scope move carries documents with their record. Add it to the next replanning.

Worth fixing, also now:
9. Impact preview (R-12, DEC-F006-12): the backend service computes the counts with count-only queries. It returns totals gained and lost only, with no breakdown by scope or level. User counts come only from seeded users in simulated mode; the contract and DEC-F006-12 say the production user count is not built yet and returns null. Never call the directory.
10. recordTable and recordIds in a refusal entry are validated against the table-name and uuid patterns first. A value that does not match is recorded as a fixed token plus its length. The receipt stays the same in all three cases.
11. Threat model: add rows and tests for POST /api/v1/access-log/exports (who may call it, page size, and the export itself logged) and for log-write load. If a log write fails, a read of a sensitive or restricted record fails closed (503). For a general read, the entry is retried from a bounded queue, and a full queue fails closed.
12. Merge order with F-010: F-010 is ahead and creates identity.hubGroupRoles and hub-roles.ts, keyed by the F-006 role ids with groupId and roles. If F-006 builds first, it creates exactly that shape, so the merge has nothing to reconcile. State this in the G3 pack.
13. F-007 held moves (F-007 OI-06): F-006 stores a held IncompleteMove against the Document record and shows its status as "moving" until the move completes. Plan it here, with a test.
14. P7 (partly) and P12 (not applicable) are accepted as stated conditions. DEC-F006-01 to -18 are confirmed as proposed, except where items 1 to 12 change them.

Do not edit human-owned files. The layering rule (DEC-F006-18) goes in pipeline/proposed/ for a person.
