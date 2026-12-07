# Change requests raised by F-034's plan (for decision at G3)

**Ready for review (G3).**

**Why change requests are needed:**
- AGENTS.md: schema changes and public-interface changes need an ADR and a G3 change request.
- Constitution P3: a change to a definition a merged feature owns goes through a change request on that feature's artefact.

**How they are made:**
- Ids CR-01, CR-02 and CR-03 are the spec's own (FR-017, FR-020, FR-001). CR-04 to CR-12 continue the same series. All are F-034's.
- Exact deltas: `contracts/cross-feature-deltas.md` (D-nn matches CR-nn).
- Each change is made at implement, in the task that needs it, after a test that fails against the current artefact, with the owning file's version raised where it has one.

**Who approves:**
- The architect approves at G3. CR-03 is decided by the tech lead and the product owner (G2 condition).
- Each owning feature's code owner accepts the edit at G5.
- Under WVR-001 one person holds these roles until 2027-03-31.

| ID | Owning artefact (feature) | What changes | Why (ID) | Breaking? | Schema change? | ADR |
|---|---|---|---|---|---|---|
| CR-01 | F-006 `packages/access-model` (`vocabulary.ts`, `kind-classes.ts`, `role-rights.ts`), access contract `KindClass`, mock `role-rights-copy.ts`, `access-answer-key.ts` | New class `totals` (kind `hub-totals`, table `srih_measureresult`); the hub administrator views and creates it; the CR-03 tables are classed `configuration`; `srih_weeklyactivity` is deliberately unclassed | FR-020, FR-027, spec CR-01 | No: a new class value; the shell ignores unknown classes (Observed) | No | ADR-F034-04 |
| CR-02 | F-006 `services/bff/src/access/security-events.ts`; `access-answer-key.schema.json` enum | An allowed create or edit on a `configuration` or `totals` table sends `admin.action` | FR-017, spec CR-02, NFR-SEC-L01 | No: adds events, removes none | No | ADR-F034-05 |
| CR-03 | F-005 contract 1.3.0 → 1.4.0, canonical model, `table-rules.ts`, records mock, seed tables | Tables `srih_interactiontype` and `srih_ratingvalue`; `interactionType` and `sentiment` from enum to code pattern; rule RS-21; mock FS-DM-02 reads `internalOnly`; migration script | FR-001, FR-002, FR-005, A-08, Q6; Story 1 scenario 10 | **Yes, for the canonical TypeScript type** (union → string); no stored record changes | **Yes** | ADR-F034-02 |
| CR-04 | F-005 contract, canonical model, CON-08 port and connector, records mock | Tables `srih_measureresult` and `srih_weeklyactivity`; `countRecords` with `CountQuery`; service operation `markWeeklyActivity`; mock rules RS-20 (no delete on reference rows), RS-22, RS-23 | FR-006, FR-019 to FR-022, FR-025, FR-027 | No: new tables and an added overload | **Yes** | ADR-F034-04, ADR-F034-06 |
| CR-05 | F-006 `access-log-entry` schema, `AccessLogEntryRow`, `access-log.ts`, F-006 contract `AccessLogEntry`, F-005 contract log columns | Optional `oldValue` and `newValue`, written only for `configuration` and `totals` tables and never for an access key | FR-003, FR-017 | No: optional fields | **Yes** (two columns) | ADR-F034-05 |
| CR-06 | F-014 `register-bff.openapi.yaml` 1.1.0 → 1.2.0; `register-reference-doors.ts`, `reference-values.ts`, `register-doors.ts`; web `register-types.ts` (generated) | Lists `topic` (+ three after CR-03); the FS §5.2 fields; reinstate; `side` filter; set order; `reorderReferenceValues`; the refusal rules of `data-model.md` §7 | FR-001 to FR-008 | **Sort order of `role` changes** (name → set order); `active: true` now accepted (reinstate) | No | ADR-F034-01 |
| CR-07 | F-010 `navigation-catalogue.ts`, `web-settings.ts`, `environment-profile.ts`, profile schema and fixtures, `bff-send.ts`, `bff-client.ts`, `vite.config.ts`; `Shell.tsx` registrations | Admin `built: true`; new item `access-report` (compliance reviewer); 15 → 16 items; `/bff/` paths with `x-correlation-id`; proxy `/bff` | FR-029, FR-035, FR-036 | **Item count 15 → 16** in a schema and its checks | No (profile schema only) | ADR-F034-07 |
| CR-08 | F-008 `scripts/simulated-elevation-services.ts`, `data/synthetic/elevation-inputs.ts` | Simulated start loads the elevation inputs as completed requests; inputs gain `submittedOffsetMinutes` | FR-035, SC-011, FR-033 | No; simulated mode only | No | ADR-F034-07 |
| CR-09 | F-009 `services/bff/src/directory-access/` | The pick-up marks business-role holders for the current week | FR-021 | No | No | ADR-F034-04 |
| CR-10 | F-004 `services/bff/src/api/me-route.ts` | A successful `GET /api/me` by a business-role holder marks "opened" once a week; a failure never changes the reply | FR-021, FR-022 | No | No | ADR-F034-04 |
| CR-11 | F-013 `served-contracts.ts`, `services/bff/src/server.ts` route table; F-043 `door-registry.ts`; F-006 `tests/security/ring-fencing-surfaces.ts` | Serve and inventory `admin-bff.openapi.yaml`; probe the admin doors and the access-report door; five new surfaces; `builtBy` gains `"F-034"` | FR-032, P10 | No | No | — |
| CR-12 | F-003 / F-048 `config/pack.json`, seeds, `generate-pack.ts`, `seed-routing.json`, `reconcile-local-pack.ts` | Next free minor pack version at rebase; new items and the answer key first; new tables routed to SYS-006; `commitment.reminders` as `[7,1,0]` | FR-033, FR-034, SYN-SEED-04 | No: a minor version | No | — |

**Not changed:**
- F-008's event list (`admin.action` exists) and F-008's access-report door and contract.
- F-019's AI switch door, which is reused as is.
- The Graph permission register (no scope) and the integration catalogue (no new system).

**Depends on a decision:**
- CR-03 is built only if accepted. If refused, the person who refuses it decides where the interaction-type and scale parts go (spec A-08).
- CR-06's `includeRetired` behaviour waits for G02 (DEC-F034-11).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/034-administration/spec.md` | G2-approved | `b3e4a85065f0` |
| `governance/approvals/034-administration/G2.yaml` | 2026-12-05 | `3941add87bf1` |
| `specs/014-stakeholder-register-and-organisation/contracts/register-bff.openapi.yaml` | 1.1.0 | `7e559bb036a3` |
| `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` | 1.3.0 | `fd3e1cae7ad0` |
| `specs/006-access-model/contracts/access-bff.openapi.yaml` | merged | `a3ddef152635` |
| `specs/008-audit-labels-security-monitoring/contracts/elevation-api.openapi.yaml` | 1.1.0 | `4869ac9db63e` |
