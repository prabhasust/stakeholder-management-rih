# CR-F031-09 — F-043 probe, F-006 ring-fencing surfaces, served contracts and hub job triggers

**Status**: Proposed; approvers the security lead (probe and surfaces) and the architect (DEC-F031-09). **Owner
features**: F-043, F-006, F-013, F-014 (merged). Additive, at each registry's documented extension point.

| Registry (**Observed**) | Change |
|---|---|
| `mocks/ring-fence-probe/door-registry.ts` `RECORD_DOORS` + `askRecordDoor` | add `getDataQualitySummary`, `listDataQualityItems` (each list, both views), `getRecordDataQuality`, `listStewardCandidates`, `getWeeklyDigest`; and probe attempts on `recertifyRecord` and `assignSteward` on a Network record by a Retail-side probe user (expected 404 or 403, nothing changed) |
| `tests/security/ring-fencing-surfaces.ts` | `builtBy` union gains `"F-031"`; new `DATA_QUALITY_SURFACES` (data-quality page, record flags, profile digest choice, digest page, notice request), each with its role rule and test (FR-024, `LATER_SURFACES_RULE`) |
| `scripts/local-system/served-contracts.ts` | serve `data-quality-bff.openapi.yaml` |
| `scripts/hub-job-triggers.ts` `extra` (via `scripts/local-system/system-definition.ts` and `scripts/start-local.ts`) | `"weekly-digest-notices"` starts the background job now (`startedBy: manual`); the scenario engine's `tick` reaches it through `sharedJobTriggers` |
| `scripts/start-background-simulated.ts` | registers `weekly-digest-notices` with its adapters (CR-F031-11) |
| `tests/system/door-inventory.test.ts` | the nine operations are served by the started system |

**Evidence**: TS-36 (probe), TS-37 (served and reached through `npm run start:local`).
