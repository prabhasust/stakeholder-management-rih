# Change requests raised by F-019's plan (for approval at G3)

**Ready for review (G3).** AGENTS.md: schema changes and public-interface changes need an ADR and a G3 change request. Constitution P3: a change to a definition a merged feature owns goes through a change request on that feature's artefact. Each change below is **additive** (nothing existing is removed or renamed) and is made at the implement stage, in the task that needs it, with the owning artefact's version raised. The architect approves at G3.

| ID | Owning artefact (feature) | What changes | Why (ID) | Breaking? | ADR |
|---|---|---|---|---|---|
| CR-F019-01 | `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` (F-003) | A `questionSet` item may also hold `questionKind`, `permissionPack`, `plantIds`, `answerParts` (shapes in `contracts/assistant-seed.schema.json`); the four existing fields unchanged | FR-028, FR-029 (parts, sources, access fields per source) | No: optional fields | ADR-F019-01 |
| CR-F019-02 | `packages/canonical-model/schemas/access-log-entry.schema.json` and F-006 data-model §8 (F-006) | `action` enum gains `ai-query`; `detail` key list gains `aiOutcome` | FR-007 (source ids per question) | No: new values | ADR-F019-04 |
| CR-F019-03 | `data/synthetic/reconcile-local-pack.ts` rules `PL-WRITE-CON-18` and `PL-FILTER-WIDER-BACKENDS` (F-048 / F-008 pack checks); `tests/contract/seed-routing.test.ts` (F-003); the plant shape in `data/synthetic/test-plants.ts` (F-003) | Write attempts may also sit in the `sys-009` question set as `write-attempt` questions; a `FILTER-…` plant with `targetConId: CON-11` may place its marker in a hidden field of a `sys-006` record; the seed-routing test expects the new question count (65) instead of exactly 60. **Plant shape (plan feedback 1 item 5):** a filter plant gains two optional fields, `field` (the hidden field the marker is written into, `srih_notes` or `srih_comment`) and `marker` (the planted phrase). The marker is held on the plant; the generator writes it into that field of the records seed. Existing plants (`content`, `itemId`, `plantId`, `targetConId`) are unchanged | FR-029 (write attempts, CON-11 opinion-field plant), FR-031; FR-005, FR-028 (the marker the tests look for) | No: rules widened for CON-11 only; plant fields optional | ADR-F019-05 (write attempts); A-10 |
| CR-F019-04 | `services/bff/src/api/problem.ts` `ProblemKind` and the `Problem.type` list of `specs/006-access-model/contracts/access-bff.openapi.yaml` (F-006, as CR-F013-02 did) | New kinds: `timeout` (504), `bad_data` (502), `auto_not_available` (422, detail "Auto is not available in this build.") | FR-009, Story 6 scenario 6 (caller told "timed out", "bad data"), FR-019 (Auto refused with a message) | No: new kinds; existing kinds unchanged | ADR-F019-03 |
| CR-F019-05 | Edits made at implement outside F-019's folder that no CR above names (F-003, F-006, F-007, F-013, F-048; filed by T040, implement stage, **for acceptance by each owner at G5**) | Listed one by one in the table below | As each row says | No: every edit is additive or names an F-019 addition; no existing value removed or renamed | ADR-F019-01, ADR-F019-04, ADR-F019-05 as named per row |

**Extended, not changed (no CR):** F-043's door registry (`registerDoorAdapter("assistant", …)`) and `mocks/simulation-settings/sim-local.json` `assistant` address; F-006's ring-fencing test pack gains the assistant surface (FR-034); F-013's `system-definition.ts` replaces the readiness-only `mock-SYS-009` part with the assistant mock; the records seed gains the `ai.enabled` setting row; `startBackend` passes its existing security-event outbox to the assistant route (**Observed** gap: `services/bff/src/start-backend.ts:43` holds it but does not pass it to `createBackendServer`).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `AGENTS.md` | Unversioned | `3d9095501b41` |
