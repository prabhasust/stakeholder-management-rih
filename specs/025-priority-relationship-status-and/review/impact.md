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

---

# Impact of pr feedback #1 (code gate, G5)

`spec.md` and `plan.md` are not changed. The feedback's change request numbers CR-F025-04, -05 and -06 were already used by
approved plan documents (Home reason words, navigation, design-system patterns), so the three new records are
**CR-F025-08, CR-F025-09 and CR-F025-10**. A person may renumber them; the code comments and notes use the new numbers.

| Artifact | Effect |
|---|---|
| `architecture/CR-F025-08-…`, `-09-…`, `-10-…` | New. Written for the code gate. |
| F-014 `services/bff/src/register/register-facts.ts` (`contactOf`) | Internal read order changed (CR-F025-08). No contract change. F-014's register store-call figures fall (209 to 32 for a page of 25). |
| F-051 count door (`countByOrganisationTypeDoor`) | Writes the one summary entry for a holder (CR-F025-09). Its contract is unchanged. The product owner checks this entry. |
| F-016 pack position of `ASM-STALE-74`, `ASM-DRAFT-ONLY` | Moved to other people (CR-F025-10); pack 2.16.0 regenerated; F-025's answer key follows. F-016's key and tests unchanged. |
| `nfr-verification-plan.md` | The budget of 62 for needs attention is kept. The 3-second quick loads are recorded, not a gate (WVR-PERF-01). Not edited (a G3 plan document). |
| `tests/support/interaction-doors.ts`, `tests/support/register-doors.ts` | Shared helpers read the large pack once. No assertion changed. |
| `tests/performance/relationship-pages.perf.ts` | Records over-budget pages instead of failing on them (as the feedback says: recorded, not a gate). The planted-delay check still fails a slow page. |
