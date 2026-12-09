# Impact of tasks feedback #1

Only `tasks.md` and `analysis.md` changed. No change to `spec.md` or `plan.md`.

| Artifact | Effect |
|---|---|
| `contracts/relationship-bff.openapi.yaml` | Not edited now. T001 will make two fixes when built: `AttentionReason` as `oneOf` per kind, and a 409 reply on `recordAssessment`. G3 will show STALE for this file then (allowed by `AGENTS.md`). |
| `contracts/relationship-answer-key.schema.json` | T022 may add the backend and connector-test parts (FR-026). Same STALE note. |
| `test-strategy.md` | TS-02 (refusals), TS-06 (log table, Home), TS-10 (409), TS-15 (overflow) and TS-33 (Home) are now carried by tasks beyond its text. It is a G3 plan document; a person may wish to update it at the code gate. Not edited here. |
| `threat-model.md` | T094 adds a pointer to the F-005 mock-token control. |
| `data/synthetic/` cases | Two new cases, `ASM-ARCHIVED` and `ASM-HEAT-OVERFLOW`, in T023 and the answer-key minimum table. |

## Reviewer note

The feedback says to cite F-006's kept-reply rule for a different body if it covers it. It does not (BE-13 returns the first reply for a repeat with the same key and says nothing about a different body), so the tasks answer 409.
