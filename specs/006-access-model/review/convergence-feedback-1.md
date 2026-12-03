# convergence gate feedback #1

Convergence feedback 1 (product owner, also tech lead, security lead and architect under WVR-001). This is the written restart decision (G10) for the stop at implement, governance/stops/2026-12-03-006-security-event-format-conflict.md, OI-F006-IMPL-01. Not approved: nothing is built yet.

Decision: option 1. F-006 adopts F-008's merged security-event format (packages/security-domain/src/events/security-event.ts) unchanged. F-008's checks are deliberate privacy controls and are not widened. Rules:
1. result: allowed, denied or failed only. A refusal is denied.
2. detail keys come only from F-008's list (step, rows, adminRole, permissionTest, origin, auditId, flowId, action, refusal, door, requestId), with values matching ^[A-Za-z0-9_.:-]{1,64}$. Use rows= where the plan had count=. A repair is type admin.action with action=repair_restore or action=repair_map_group; the alert rule from tasks feedback 2 item 5 (T115, T116) matches those two action values. The refusal reason goes in refusal=.
3. user is the directory object id, never preferred_username or any sign-in name.
4. A request that touches records in several scopes sends one event per scope, each carrying the most restrictive sensitivity among that scope's records (fail closed, constitution 1.2.0 P7). No event has an empty scope or sensitivity.
5. record: a real table and record id only. A refused id that does not match the id pattern sends no record field and puts refusal=invalid_target in the detail. A settings change uses table srih_setting with the setting row's id, never the setting key text.
6. A send that F-008's builder rejects is a defect, never only a logged diagnostic. Add a failing test that every event F-006 can send passes F-008's builder unchanged, and that the outbox receives it.
Update data-model section 9, the access-model port section 5, the plan's DEC-F006-06 and the affected tasks' notes in implementation-notes.md as the record of this decision. tasks.md stays ticks only.

Then build every task test first, from T001, Phases 1 to 3 included. The dependency-cruiser rule for packages/access-model is a person's change. List it in the G6 pack and continue; the scan test covers it until then.

No commits (the coordinator commits). Run build, test, lint, type-check, check_residency.py, check_graph_scopes.py and check_traceability.py for 006 (uv run --with pyyaml --with jsonschema), and refresh the G6 pack.
