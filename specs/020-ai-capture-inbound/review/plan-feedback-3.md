# plan gate feedback #3

G3 (plan) returned for a third, short revision for F-020 by the coordinator agent (claude-coordinator), product owner delegate under DLG-001, 10 Dec 2026.

Blocking (review pass 3): docs/architecture/architecture.md flow S5 (sentiment field mode change) still allows Suggest outside simulated mode when privacySignOff is present and non-empty. Change it to the narrowed SM-02: outside simulated mode Suggest is refused in this build whatever is entered; in simulated mode the administrator records the sign-off and an empty part is a 400 (SM-03).

Also (Worth fixing of pass 3): regenerate the G3 pack hashes after the fix; add a note to clarifications-pending.md Q4 that plan feedback 2 narrowed the rule; order T-SEN-05, T-SEN-06 and T-SEN-07 in test-strategy.md and say what each covers. Change nothing else.
