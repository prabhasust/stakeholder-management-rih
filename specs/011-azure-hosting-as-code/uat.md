# User acceptance scenarios: Azure Hosting as Code (F-011)

**Status**: Draft by agent (D09). People run these; an agent never does. Scenarios 1 to 4 need no tenant and no sign-in. Scenarios 5 to 8 need the pinned Bicep CLI. Scenarios 9 to 11 are the sandbox checks of `implementation-notes.md` (T067) and need the UST tenant. Every value used is synthetic.

Run from the repository root. Commands are those of `contracts/commands.md`.

| # | Story / ID | Do this | Pass | Fail | By | Mode |
|---|---|---|---|---|---|---|
| UAT-01 | US1-AC1 to AC3, FR-006, SC-001 | Run `npm run check:profile -- tests/fixtures/f011/ust-internal.profile.json`, then on a copy whose primary region is a region outside Australia | First: `accepted`, exit 0. Second: `refused`, `region-not-australian` naming the field and the allowed list, exit 1 | A non-Australian region is accepted, or the field is not named | Product owner | Simulated |
| UAT-02 | US1, FR-007, FR-025, SC-008 | On a copy of the fixture, put a secret-shaped value in a setting and a literal subscription identifier where a `ref:` name belongs. Run the check with and without `--json` | `refused` with `secret-value` and `literal-in-reference-field`; neither value appears in any output | Any value is echoed | Security lead | Simulated |
| UAT-03 | US1-AC5, AC6, FR-008, FR-027, SC-006 | Run the check on the client fixture with a `mockHub` added, and on a client fixture without a *Production* environment | `simulation-in-client-profile`; `environment-type-missing` naming the missing type | Either profile is accepted | Product owner | Simulated |
| UAT-04 | US4-AC1 to AC4, FR-020, SC-004 | Run `npm run check:profile -- infra/profiles/ust-internal.proposed.profile.json` | `not-ready-to-deploy`, exactly 12 placeholders, no reason line, exit 2; no real identifier, address or domain in the file | Another count, or any reason line | Product owner | Simulated |
| UAT-05 | US2-AC1 to AC3, FR-001, FR-002, SC-002, SC-003 | Run `npm run hosting:describe` for SIM-DEV from the UST fixture and for one environment of the client fixture, with the synthetic references file | Both write `template.json` and `parameters.json` outside the repository; same template path; only profile values differ; last line `HOSTING DESCRIPTION WRITTEN` | A value from one profile in the other's output, or an environment value in `infra/` | Tech lead | Simulated, needs Bicep CLI |
| UAT-06 | US2, FR-012, FR-017 | Describe SIM-DEV without, then with, `importedCertificates` | First: `CERTIFICATE PENDING: SIM-DEV`, no gateway or public IP. Second: exactly one of each | A gateway before a certificate is named | Platform owner | Simulated, needs Bicep CLI |
| UAT-07 | US3, FR-011 to FR-016, FR-018, FR-019, FR-026 | Run `npm run test:infra` with the pinned CLI | `bicep lint` has no error and every suite of `tests/infra/` passes (TS-25 to TS-41, TS-47) | Any failure. A finding is fixed in the template, never in the test | Tech lead | Simulated (structural only) |
| UAT-08 | FR-024, NFR-LIC-02, NFR-LIC-03 | Compare the resource counts of the compiled templates with `cost-model.md` and with `tests/unit/cost-model-counts.test.ts` | Counts equal; the cost owner is named; both postures shown | A difference (record it, do not edit the plan) | Cost owner | Simulated |
| UAT-09 | S-01, S-09, S-10 | Run the deployment preview (what-if) for SIM-DEV in the UST tenant from the filled profile | Only the plan's resource types, in Australian regions (private DNS `global`); tag exemptions and the six role ids confirmed; routes as inferred | Any other type, location or route | Platform owner, security lead | **Sandbox only** |
| UAT-10 | S-02 to S-05 | Test TLS below 1.2, the CSP header, direct requests to every container app and the hub, and a SIM-DEV call to the hub through its private endpoint | TLS 1.0 and 1.1 refused; header present; nothing answers except the entry point; hub key read succeeds privately | Any differing result | Security lead, platform owner | **Sandbox only** |
| UAT-11 | S-06 to S-08 | Check replicas at 0 outside working hours, send a test budget alert, confirm the billing currency is AUD, and redeploy SIM-DEV to its recovery region with the same code, timed against four hours | 0 replicas; alerts at 70% and 90% received; AUD; redeploy with only region and names changed | Running replicas, no alert, another currency, or a code change needed | Platform owner, cost owner | **Sandbox only** |
| UAT-12 | FR-022, FR-023, SC-007 | Run local start with no `environments/` folder; review the change set | Ready within five minutes; no path under `environments/`; no `az` call; no sign-in | Local start needs a profile or tenant | Tech lead | Simulated |

**Not proved by any mock or structural test** (NFR-INT-11): access rules for the three groups (readers, security readers, elevation), the deploying identity's limited rights, TLS and entry-point behaviour, network deny-by-default, the hub's private reachability and the billing currency. UAT-09 to UAT-11 are the only evidence for these.

## Sources used

| Path | Version | SHA-256 (first 12) |
|---|---|---|
| `specs/011-azure-hosting-as-code/spec.md` | Edited after G2 by G3 feedback 1 | `9847645c67e2` |
| `specs/011-azure-hosting-as-code/tasks.md` | G4, plus Phase 8 by converge | Not hashed here |
| `specs/011-azure-hosting-as-code/implementation-notes.md` | Implement run | Not hashed here |
