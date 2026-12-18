# tasks gate feedback #1

G4 (tasks) returned for F-033 by the coordinator agent (claude-coordinator), product owner delegate under DLG-001, 10 Dec 2026. Tasks review pass 1: 2 blocking; analysis 0 critical, 4 high. Change only tasks.md (and analysis.md if you re-run it). Coordinator decisions:

1. Change requests (tasks.md line 18; analysis H2): replace the sentence with this. The coordinator G3 approval under DLG-001 is the decision to build CR-F033-01, 03, 04, 06 and 07, CR-F033-02 parts A to D, and CR-F033-05 as a per-route limit following CR-F016-05. CR-F033-02 part E narrows a security control, which is not delegated: it is built as written because it is the most restrictive interim, and the security lead confirms it at the code gate. CR-F033-05 is also listed for the security lead at the code gate. The CR and ADR files keep their Proposed status until a person records them; do not edit them.
2. F-020 (analysis H1): add a line "Decision at G4": the build starts now with the AI part held (DEC-F033-01), as the plan allows; F-033 merges only after F-020 has merged; the held AI part is wired in the round after F-020 lands. State which tasks wait for F-020.
3. Q5 (analysis H3): option A was given by the product owner to the coordinator on 10 Dec 2026; the owner records it at the code gate. Say this instead of final.
4. Task count (analysis H4): 107 tasks against the cost model estimate of at most 40 is a cost question for the cost owner, which is not delegated. Add it to the open items for the product owner; do not cut tasks.
5. Also fix: add contracts/notes-workbooks-ports.md to the stale-approval list (M2); T019 and T017 cover content types 17 to 20 (L1); T035 adds the empty-file case and T036 names both duplicate kinds (L2, L3); T104 lists sandbox credential retrieval through a managed identity (L5); T032, T039 and T062 run one after another (L7).

Change nothing else.
