# F-048 NFR Verification Plan (D05)

| ID | Target | How verified | Environment | When | Evidence | Owner |
|---|---|---|---|---|---|---|
| NV-01 (NFR-001, SC-007; SIM-TEN-08, IT-101 for the mocks that exist) | `npx tsx scripts/start-local.ts --smoke` starts the hub placeholders and the F-002 mock suite. Each of the 24 seeds must be ready in an isolated run within 300 s, the smoke result `success`, and 0 non-loopback connections | An integration test runs the command as a child process, times it, and installs a guard on `net.connect` and `dns.lookup` that records any non-loopback host | Developer machine and the build pipeline, no tenant, no credential. Pipeline runner class: `ubuntu-latest` (`pipeline/proposed/ci.yml`); on a developer machine, that machine, with the OS and CPU count in the evidence | Every change | Test report with `elapsedMs`, the seed count, OS and CPU count | Test lead |

**Terms in NV-01 (NFR-001, SC-007).** "Mock" means a mock the F-002 framework can run from a seed: a run created by
`MockRunManager.create` for one of the 24 seeds. No per-backend mock process exists yet (**Observed**: `mocks/`
holds only `shared/` and `fixtures/`). "Start" means that run is created, loads its seed through `loadMockSeed` and
reports ready. A per-backend process that a later feature adds is covered by IT-101 at F-036.
| NV-02 (NFR-002; NFR-SEC-D07, NFR-INT-10, SIM-ENV-05, SYN-SAF-01) | Synthetic data only in the pack, plants, report, seeds and test list | F-003 `validatePackSafety` extended to `plants.json`, the report and fault fixtures. TS-14 (test list invented-only, fictional organisation). TS-15 (no stand-in name left) | Build pipeline | Every change | Safety test report | Security lead |

**Invented-only review (NV-02, TS-14).** No automated test can show that an invented name equals no real
person's. The security lead (the product owner under WVR-001) reads the committed test list and `name-lists.json`
at the code gate (G5) and records the result in the G5 pack. Real screening, or the nominated reviewer's check of
every name, is recorded and checked at F-036 (Manifest decision 5). Until then the name-screen report's `passed`
says only that screening ran against the list used.
| NV-03 (SYN-CHK-08, §14 gate 6) | Reconciliation passes | `npm run reconcile` in the test suite (TS-06) | Build pipeline | Every change | Reconciliation output | Test lead |

**Performance note:** no other performance target applies. Generation time is not a requirement. The
NFR-PERF targets concern the hub, which this feature does not change.

**Accessibility:** no user interface; WCAG not applicable.

**Mock evidence:** NV-01 proves start-up on mocks only. It is not evidence of real access, AI or report security (NFR-INT-11, GTE-INT-06).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
