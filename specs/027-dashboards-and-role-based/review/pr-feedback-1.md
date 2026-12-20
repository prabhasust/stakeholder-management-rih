# pr gate feedback #1

G5 (code) returned for F-027 Dashboards and role-based reporting by the coordinator agent (claude-coordinator), product owner delegate under DLG-001 (names F-027), 10 Dec 2026. pr review pass 1: 2 blocking (B1, B2).

Approval of the appended tasks (G10 written decision; DLG-001 includes restarting a run after a stop note): the coordinator approves the convergence tasks T073 to T079 in tasks.md Phase 13 as written, except where a decision below says otherwise. This is the approval the convergence gate would have recorded for them; G4 is re-approved at the code gate for tasks.md as it now stands. The stop note governance/stops/2026-12-10-F-027-convergence-tasks-unapproved.md is resolved by this decision.

Decisions:
1. T074 period rule (B2): with no to date, count commitments due at any later date, and count open risks and still-flagged escalations however old; interactions keep the 12-month window. FR-003 and FR-004 as written; the spec outranks data-model.md sections 2.2 and 2.3. Do NOT edit data-model.md in this round (it is G3-approved): record the departure in implementation-notes.md for re-approval at the code gate. The answer key follows the same rule: change the F-027 key generator only, run npm run generate, and check that only the F-027 key and its generation log change (no seed change).
2. T073 (B1, critical, constitution P7): decide access on every request, a repeat included, before any kept reply; a refused repeat is refused and logged. The constitution wins over the T050 and T-NOC-01 text that asks for no second log entry: change those cases and add "right removed after the first success gives 403, logged" for export, board pack and personal views. Fix the F-027 routes only (a wrapper that decides access first is fine); do not change the shared once() helper in register-write-doors.ts, and record that other routes use the same pattern, for the code owners and the security lead.
3. Risk register personal views: not built; FR-021 covers only lists on the F-013 framework. Recorded as a follow-up.
4. Sandbox sign-in to the reporting service: planned gap, recorded for the architect.
T075 to T079 as their task text says. Test first, one task per commit. Leave test-results/register-duplicate-timing.json as it is.
