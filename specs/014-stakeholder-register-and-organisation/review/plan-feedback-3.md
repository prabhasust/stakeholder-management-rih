# plan gate feedback #3

Plan feedback 3 (coordinator agent, acting for the product owner under the overnight delegation of 4-5 December 2026). This decides the one pass-3 blocking finding. Feedback 1 and 2 stand.
Change-history values (class security) are enforced by design, the most restrictive way:
(a) The second option: `changes` ({ field, earlier, new }) is filled only for a separate audit call context, of the same pattern as DirectorySyncCallContext, that is never given to any user route. F-006's access-reads.readChangeHistory and its ChangeHistoryEntry stay exactly as they are (action, user, time, no values); no change to F-006's behaviour and no new user-facing door.
(b) The mock's copy of the rules matches: an RS rule that returns `changes` only to the audit call context, never to any persona's user call.
(c) The CON-08 history-values test reads as the audit call context (not a business persona). Add the negative test: a business user who may open the record calls readChangeHistory and gets entries with no `changes`; and the mock refuses `changes` to every persona.
(d) Update T-21's control, DEC-F014-13, the audit-persona ASSUMPTION (now the audit call context) and G3 pack §5 to match.
Change nothing else. Then rerun the self-check.
