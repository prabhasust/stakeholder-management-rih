# Change requests raised by F-027's plan (for approval at G3)

**Ready for review (G3).** AGENTS.md: schema changes and public-interface changes need an ADR and a G3 change request.
Constitution P3: a change to a definition a merged feature owns goes through a change request on that feature's
artefact. Each change below is **additive** (nothing existing is removed or renamed) and is made at the implement stage,
in the task that needs it, with the owning artefact's version raised. The architect approves at G3; the owning feature's
code owner accepts the edit at G5. Identifiers as `data-model.md`.

| ID | Owning artefact (feature) | What changes | Why (ID) | Breaking? | ADR | Test |
|---|---|---|---|---|---|---|
| CR-F027-01 | F-005: `packages/canonical-model/schemas/` (new `personal-view.schema.json`), `packages/canonical-model/types.ts` (`TABLE_NAMES` gains `personal-view`), `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` (entity set `srih_personalviews`), `mocks/record-store/` (the table in its store) | New table `srih_personalview` with the fields of `data-model.md` §8.1, `x-table: srih_personalview`, `x-owner-column: responsiblePerson` (so F-018's owner-only rule and the records mock's RS-21 apply unchanged), `scope` and `sensitivity` from the common schema; every field with `x-data-class` | FR-021, FR-023; A-12 | No: a new table; no existing table, field or rule changes | ADR-F027-04 | T-PV-01, T-PV-02 |
| CR-F027-02 | F-006: `packages/access-model/kind-classes.ts`, `role-rights.ts` (`GrantCondition`), `mocks/record-store/role-rights-copy.ts` | **A**: `srih_personalview: "business"` in `KIND_CLASS_OF_TABLE`. **B**: new grant condition `personal-view` ("a Personal View row; asks nothing more; the owner-only rule narrows it to the owner"), added to `view`, `create`, `edit` and `delete` of `engager`, `relationship_owner`, `se_lead`, `approver`, `data_steward`, `executive`; nothing for `hub_administrator`, `compliance_reviewer`, `support_admin`. The condition decides only `srih_personalview`; on any other table it grants nothing | FR-021, FR-023; DEC-F027-15 | No: a new class entry and a new condition; no existing grant widened | ADR-F027-04 | T-PV-02 |
| CR-F027-03 | F-006: `packages/canonical-model/schemas/access-log-entry.schema.json` (`detail` pattern), F-006 data-model §8, `specs/006-access-model/contracts/access-bff.openapi.yaml` and `record-store-access.openapi.yaml` (their copies of the pattern), `services/bff/src/access/access-logging-steps.ts` (`ReturnedRows`) | **A**: the `detail` key list gains `view`, `format`, `leftOut`, `filterRole`, `filterTopic`, `filterOrganisation`, `filterOwner`, `filterFrom`, `filterTo` (values in the existing value pattern; uuids and dates fit). **B**: `ReturnedRows.alwaysLogged?: boolean` (default `false`); when `true` a read writes its entry whatever its rows hold. Only F-027's report reads set it | FR-014 (every view, drill-through, export and pack request gives one entry with view, format, filters and `leftOut`) | No: new keys and an optional field; every existing caller behaves as before | — | T-LOG-01, T-LOG-02 |
| CR-F027-04 | F-010: `packages/navigation-catalogue/navigation-catalogue.ts` | The `dashboards` item (**Observed** line 88) `built: false` → `built: true` | FR-001 | No: one value | — | T-VIEW-01, T-VIEW-02 |
| CR-F027-05 | F-013: `apps/web/src/shared/records/ListFilterBar.tsx`, `RecordList.tsx`; F-013 `contracts/building-blocks-ui.md` | `ListFilterBar` gains an optional prop `personalViews?: { listId; currentFilters; applyFilters; columns; readAllRows }`; when given, it shows the views menu (F-050 FR-031's place) from `apps/web/src/shared/records/personal-views/`. `RecordList` fills its existing `personalFilters` and `charts` slots (**Observed** line 63) from the same parts when given a `listId`. A list that passes neither is unchanged | FR-021, FR-022 ("a later list screen built on the framework gets the same ability without change to this feature") | No: optional props; slots already exist | ADR-F027-04 | T-PV-01, T-PV-04 |
| CR-F027-06 | F-013: `scripts/local-system/system-definition.ts`, `start-system.ts`; `mocks/simulation-settings/sim-local.json` | The part `reports-mock` (HTTPS `127.0.0.1:3449`) replaces the generated readiness-only `mock-SYS-008` part: `sys-008` joins `SEEDS_WITH_THEIR_OWN_PART` (**Observed** line 193, today `sys-009`, `sys-017`); `PortPlan` (lines 69 to 87) gains `reports`; the backend is given CON-10; the reports address in the simulation settings | FR-041, NFR-002; P10 (served when started) | No: one generated part replaced by a real one for the same seed; every other part unchanged | — | T-START-01 |
| CR-F027-07 | F-043: `mocks/ring-fence-probe/door-registry.ts` (and F-006's ring-fencing test pack's surface list) | A door `reports` registered at the documented extension point: the probe's Retail-side identity tries `getDashboardView`, `listFigureRows` and `exportDashboardView` for every view and expects nothing from Network; the ring-fencing pack lists reports as a surface | FR-016; NFR-RF-01, NFR-RF-04; SIM §5.6, §8 step 11 | No: a new door | — | T-RFP-01 |
| CR-F027-08 | F-003 / F-048: `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json`; `data/synthetic/test-plants.ts`, `generate-pack.ts`, `derive-seeds.ts`, `config/pack.json`; `specs/048-local-data-pack-at/contracts/plants.schema.json` | **A**: the mock-seed schema gains optional top-level `report` and `rowRules` (shapes in `contracts/reports-seed.schema.json`), and a record's `permittedViewers` may be empty (`minItems` 1 → 0) only for a `sys-008` restricted plant row, which no rule gives. **B**: `ACCESS-018` re-mapped from the mock personas to `visibleTo` `0e5a1000-0000-5000-8000-52ba8824e709` and `hiddenFrom` `0e5a1000-0000-5000-8000-c47f46ebfaf4` (A-10, DEC-F027-03). **C**: new filter plant `FILTER-014` (`content: "opinion-field"`, `targetConId: "CON-10"`, `field: "srih_notes"`, `marker` written at build time under WVR-002) on an interaction a report row is derived from. **D**: pack `2.15.0` → `2.16.0` and every seed re-derived (FR-046). The answer key gains `reports-answer-key.json` | FR-042 to FR-047 | No: optional fields; one plant re-pointed to seeded users (its id and meaning unchanged); one plant added; the version raised as every pack change does | — | T-SEED-01 to T-SEED-07, T-KEY-01 |

**Extended, not changed (no CR):** F-006's `logRefusal`, `listRecords`, `readOne`, `loggedAsOneRead` used as they are;
F-023's `rating-bands.ts` read, not changed; F-050's `CountTiles`, `TrendChart`, `StatusBar` used as they are;
`packages/design-tokens/` gains a new file `powerbi-theme.ts` and the script `tokens:powerbi-theme` (no token changed).

**Not changed by the agent (human-owned)**: `governance/semantics/integration-catalogue.yaml` SYS-008 `pattern` wording
(OI-F027-01); `governance/standards/graph-permission-register.yaml` Power BI delegated permissions (OI-01, DEC-F027-07);
`governance/standards/licence-consumption-register.yaml` LIC-005 quantity (OI-06).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/003-synthetic-data-pack-and/contracts/mock-seed.schema.json` | F-003 (with CR-F019-01, CR-F028-03) | `ff7394d06516` |
| `specs/005-record-store-connector-and/contracts/record-store-webapi.openapi.yaml` | F-005 | `15e70019c3fb` |
| `packages/access-model/role-rights.ts` | F-006 (with later CRs) | `d4737e6b37ed` |
| `packages/canonical-model/schemas/access-log-entry.schema.json` | F-006 (with CR-F019-02) | `cba3ac151a17` |
| `packages/navigation-catalogue/navigation-catalogue.ts` | F-010 | `890c9f46fc6c` |
| `apps/web/src/shared/records/RecordList.tsx` | F-013 | `eff9e1ebe0e3` |
| `apps/web/src/shared/records/ListFilterBar.tsx` | F-013 | `6b4db188a36c` |
| `scripts/local-system/system-definition.ts` | F-013 | `8e0737c77169` |
| `mocks/ring-fence-probe/door-registry.ts` | F-043 | `3406f77594e5` |
| `data/synthetic/test-plants.ts` | pack 2.15.0 | `4c0e2a39572d` |
