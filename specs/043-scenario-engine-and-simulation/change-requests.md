# G3 change requests: F-043 Scenario Engine and Simulation Support

**Status**: Ready for review. Both requests are raised because `AGENTS.md` says a new dependency and a public API change need an ADR and a G3 change request. The product owner approved the decisions behind them at plan feedback 1 on 2026-12-01 (PD-09 and PD-12, `review/plan-feedback-1.md`). Under WVR-001 the product owner also holds the tech lead and architect roles. A request takes effect when G3 is approved; this file records it, it does not approve it.

## CR-F043-01: `js-yaml` as a direct dev dependency

| Field | Value |
|---|---|
| Change | Add `js-yaml` 4.3.2 to `devDependencies` with an exact pin. Used only in `mocks/scenario-engine/scenario-file.ts` and `mocks/direct-call-proxy/proxy-settings.ts`, always with the JSON schema |
| Licence | **MIT**. **Observed** in `package-lock.json` (entry `node_modules/js-yaml`, version 4.3.2); its one dependency `argparse` 2.x is not new. SC-22 requires licences to be on the allow list kept by the tech lead; that list is not in the repository (**Observed**: `governance/standards/security-standard.md` SC-22 names it but holds no list), so the tech lead's approval of PD-09 is the record that MIT is accepted |
| Why | SIM-RT-02 and FR-002 require YAML scenario files a business analyst can read; Node.js 24.18.0 has no YAML reader; the radar v2.7.0 lists no YAML library (**Observed**) |
| Why not the alternatives | `yaml` is not in the lock file and adds new code; a hand-written reader is harder for the pair to maintain (P2); JSON files break SIM-RT-02 |
| New code downloaded | None. The same version is already locked and installed as a transitive dependency of `@eslint/eslintrc`; only its role changes |
| Ships to a client? | No. `mocks/` is never imported by shipped code (`.dependency-cruiser.cjs`, rule `product-code-never-imports-mocks`) |
| Cost | Zero licence or run cost (`cost-model.md`) |
| Rollback | Remove the line from `devDependencies`; the transitive copy remains for ESLint |
| ADR | `architecture/ADR-001-js-yaml-for-scenario-files.md` |
| Decision | PD-09, product owner (tech lead role), 2026-12-01: approve |
| Gate | G3 |

## CR-F043-02: Shared mock-control interface 1.1.0

| Field | Value |
|---|---|
| Change | Extend F-002's merged mock-control interface additively, from 1.0.0 to 1.1.0: a per-run simulated clock; an engine event intake (`POST` and `GET …/engine-events`) with a registry each mock's feature fills in; a control view of engine-played items; `x-request-id` honoured; `origin` on request-log entries; reset also clears the clock and intake state; personas loaded from the simulation cast; `sim-` seeds |
| Contract | `contracts/mock-control-extensions.openapi.yaml`. F-002's `mock-control.openapi.yaml` is not edited; the contract loader accepts the extension |
| Why | The spec (A-01) found that F-002 offers no clock, no intake and no caller request identifier. SIM-RT-04 and SIM-RT-08 need the engine to set simulated time directly. A-01 says F-043 builds no second mock framework |
| Compatibility | Additive only. Existing 1.0.0 callers and F-002's tests are unchanged; each new operation is under a new path |
| Who is affected | Every later mock feature registers an intake in `mocks/shared/engine-intake-registry.ts` (Clarification Q2) |
| Ships to a client? | No. Test-only, under `mocks/` |
| Cost | Zero |
| Rollback | Revert the merge commit; mock-control returns to 1.0.0 with no stored data to migrate. Roll back before any later feature registers an intake, or together with it |
| ADR | `architecture/ADR-002-extend-shared-mock-control.md` |
| Decision | PD-12, product owner (tech lead role), 2026-12-01: approve |
| Gate | G3 |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/043-scenario-engine-and-simulation/review/plan-feedback-1.md` | Plan feedback 1, 2026-12-01 | `0a0337458382` |
| `specs/043-scenario-engine-and-simulation/architecture/ADR-001-js-yaml-for-scenario-files.md` | F-043 | `f3069079c7ea` |
| `specs/043-scenario-engine-and-simulation/architecture/ADR-002-extend-shared-mock-control.md` | F-043 | `e4e80f7aa38e` |
| `package-lock.json` | As on branch `sdd/F-043` | `325c79d6dd71` |
| `governance/standards/security-standard.md` | SC-22 | `4b287bcff04c` |
