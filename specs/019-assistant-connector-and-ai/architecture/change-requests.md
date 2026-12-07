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

## CR-F019-05: edits outside F-019's folder named by no other CR (T040, 2026-12-06)

**Ready for review (G5).** Filed at implement. Each owner accepts or refuses at G5; a refusal is written up as a G01 stop note naming the edit. The pack-version edits are not here: Decision CF1 reverted them (`implementation-notes.md` §10). Owner means the code owner of the feature's files under `.github/CODEOWNERS`.

| # | File (owning feature) | Edit | Reason (F-019 requirement or decision) | Owner who accepts |
|---|---|---|---|---|
| a1 | `specs/006-access-model/contracts/access-bff.openapi.yaml` (F-006) | `AccessLogEntry.action` gains `ai-query`; 1.0.0 → 1.1.0 | Copy of CR-F019-02: the log-read reply carries the entries FR-007 writes | F-006 owner |
| a2 | `specs/006-access-model/contracts/record-store-access.openapi.yaml` (F-006) | `AccessLogEntryCreate.srih_action` gains `ai-query`; 1.0.0 → 1.1.0 | Copy of CR-F019-02: the records mock checks every log write against it (FR-007) | F-006 owner |
| a3 | `packages/access-model/vocabulary.ts` (F-006) | `LogAction` gains `ai-query` | Copy of CR-F019-02 (FR-007) | F-006 owner |
| a4 | `packages/canonical-model/types.ts` (F-005 / F-006) | `AccessLogEntryRow.action` gains `ai-query` | Copy of CR-F019-02 (FR-007) | F-006 owner |
| b | `tests/unit/outcome-unknown-problem.test.ts` (F-006) | Lists CR-F019-04's three kinds, which its `satisfies Record<ProblemKind, true>` requires | CR-F019-04 (FR-009, FR-019) | F-006 owner |
| c | `specs/048-local-data-pack-at/contracts/plants.schema.json` (F-048) | Optional `field` and `marker` on a filter plant | Contract form of CR-F019-03's plant shape (FR-005, FR-028) | F-048 owner |
| d | `data/synthetic/documents-seed.ts` (F-007 / F-003) | The access plant's routing and responsible person | DEC-F019-03 (ACCESS-019 visible to U1, hidden from U3) | F-007 owner |
| e | `data/synthetic/reconcile-local-pack.ts` rule `P-FILTER-PLANTS` (F-048) | Leaves the CON-11 filter plant out of the SDS's count of twelve | CR-F019-03 (FR-029); the rule is not named there | F-048 owner |
| f1 | `tests/unit/test-plants.test.ts` (F-003) | 13 filter plants; the SDS's twelve still checked exactly; a FILTER-013 case | CR-F019-03 (FR-029) | F-003 owner |
| f2 | `tests/unit/access-plants.test.ts` (F-006) | The CON-11 plant is left to `assistant-seed.test.ts`, as CON-08's is to F-006 | CR-F019-03 (FR-029) | F-006 owner |
| f3 | `tests/unit/framework-pack-items.test.ts` (F-013) | The framework block is checked just before F-019's `ai.enabled` item | Data-model §4 (`ai.enabled` seeded `true`) | F-013 owner |
| f4 | `tests/integration/record-validation-reference.test.ts` (F-013) | `ai.enabled` is left out of the exact list and checked as `"true"` | Data-model §4 | F-013 owner |
| g1 | `data/synthetic/derive-seeds.ts`, `data/synthetic/generate-pack.ts` (F-003 / F-048) | Call F-019's question-set and answer-key builders and write their output | T011, T017 (FR-028 to FR-030, SYN-SEED-01) | F-048 owner |
| g2 | `services/bff/src/server.ts` (F-004 / F-006 / F-013) | The route `POST /api/v1/assistant/questions` in the route table; options `assistant` and `securityEvents`. On this route only, a 401 with no verified token and the per-client 429 are written once to F-006's log as a refusal naming no one; an unreadable body is answered by the route (400 naming `question`). T029 adds the five AI control routes (`GET`/`PUT /api/v1/ai/switch`, `GET /api/v1/ai/field-modes`, `GET`/`PUT /api/v1/ai/field-modes/{table}/{column}`), dispatched to F-019's `ai-controls-routes.ts`; the two `PUT`s read a body | T022, T029 (FR-001, FR-007, FR-018, FR-019); DEC-F019-13 | F-006 owner, F-013 owner |
| g3 | `services/bff/src/start-backend.ts` (F-004 / F-009) | Passes `assistant` and its existing security-event outbox to the server | T022; the "Extended" line above (the outbox gap) | F-009 owner |
| h | `mocks/document-store/server.ts` (F-007) | An opt-in run setting `tokensForHubUsers`: the run also issues a user token per seeded hub user. Off by default, so F-007's runs are unchanged | T022 (FR-003 titles, FR-004 reads as the user): the backend reads a document source as U1 to U4, who have no alias token | F-007 owner |
| i1 | `scripts/local-system/system-definition.ts`, `scripts/local-system/start-system.ts` (F-013) | The `assistant-mock` part and its port; the documents run made with `tokensForHubUsers`; the backend given CON-11 and the documents gateway | T015, T022 (FR-027); the "Extended" line names only the part | F-013 owner |
| i2 | `scripts/local-system/served-contracts.ts` (F-013) | The vendor contract excluded (a vendor interface); `assistant-bff.openapi.yaml` served by the backend | T015, T022 (F-013 FR-003 guard) | F-013 owner |
| i3 | `tests/helpers/started-system.ts` (F-013) | The assistant controls, `records.readRows` and `hubSecurityEvents()` for F-019's tests | T008, T019, T020 | F-013 owner |
| i4 | `tests/integration/local-start-simulation.test.ts` (F-043) | The ready line for seed `sys-009` is the `assistant-mock` part's; every other seed keeps `mock-<SEED>` | T015, T-START-01; the "Extended" line (the part replaced) | F-043 owner |
| j1 | `mocks/ring-fence-probe/door-registry.ts`, `mocks/ring-fence-probe/probe.ts` (F-043 / F-013) | The assistant door: `probeAssistantDoor` and `classifyAssistantReply`; `--assistant-door <plan>`, its report (users named by place, never by id) and `registerDoorAdapter("assistant", …)`. A run whose assistant door was not tested is `incomplete`, never `pass`. The shared HTTPS sender waits out one 429 for its `Retry-After` (at most 60 s), for the record doors too | T027 (FR-034, named by the task); fail closed as F-013's B8 | F-043 owner, F-013 owner |
| j2 | `tests/security/ring-fencing-surfaces.ts`, `tests/security/access-ring-fencing-pack.test.ts` (F-006) | The `assistant` surface (built by F-019) and its mover check, which is F-006's `read` check: the source check reads through the same `readOne` | T025, T027 (FR-034; F-006's LATER_SURFACES_RULE) | F-006 owner |
| j3 | `tests/system/access-probe-records.test.ts` (F-013) | Its passing run also gives `--assistant-door`, since a run with the assistant door untested is now `incomplete` | T027 (j1) | F-013 owner |
| k1 | `scripts/local-system/start-system.ts`, `scripts/local-system/system-definition.ts` (F-013) | A test-only start option `assistantHarness` (connector settings, the breaker's clock, the mock's Retry-After, the token options), refused without the harness marker like `backendExtras`, and handed to the assistant part | T030 (FR-008, FR-009; TF1 item 8: the breaker's clock seam, no 30 s wait) | F-013 owner |
| k2 | `tests/helpers/started-system.ts` (F-013) | Passes `assistantHarness` through to the start | T030 (k1) | F-013 owner |
| k3 | `vitest.offline.config.ts` (F-005 / F-009) | Two include patterns, so the whole F-019 suite also runs with no network beyond loopback | T035 (named by the task; T-OFF-01, NFR-004, NFR-INT-09) | F-005 owner |

**Proposal from mid-build decision 1 (`review/midbuild-decisions.md`), for the architect and the F-006 owner at G5.** F-006's AM-15 is unchanged, so a document source in an AI query entry is stored as `invalid:<length>`. This is a known audit gap: a reader cannot tell which document was cited. **PROPOSAL**, one of:
- (a) name a document by a uuid the hub assigns, so it passes AM-15 as a record id does; or
- (b) add a separate `srih_documentids` field to F-006's access-log contract for document sources.

Nothing is built for either until a person chooses.

**Decided: (a)** (pr feedback 1 item 1, code gate decision 1, 6 Dec 2026, coordinator under DLG-001). A document source is logged as the uuid version 5 of `<driveId>:<itemId>` in the fixed SRIH document namespace (`services/bff/src/assistant/document-log-id.ts`, `node:crypto`, no new dependency). It passes AM-15 as a record uuid does. F-006's AM-15 and its contract are unchanged, so no change request to F-006 is needed. Data-model §5.2 says so. The decision record for `governance/decisions/` is a PROPOSAL for the product owner to file (`implementation-notes.md` §11).

**Check (T040, Observed 2026-12-06).** The command in T040 lists 44 tracked files. Each is named by a row of CR-F019-01 to CR-F019-05, or is F-019's own (`assistant-*` files, `data/synthetic/assistant-*.ts`, `tests/helpers/assistant-*.ts`). New untracked files are F-019's own (`scripts/simulated-assistant-services.ts`, `services/bff/src/assistant/*`, `tests/**/assistant-*`). The output and the mapping are in `implementation-notes.md` §6.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `AGENTS.md` | Unversioned | `3d9095501b41` |
