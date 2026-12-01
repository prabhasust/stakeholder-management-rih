# F-011 Implementation notes: Azure hosting as code

**Status of this run: partial.** The profile check, the describe step, the fixtures, the proposed UST profile, the Bicep templates and the documents are written. The unit suite passes. **The Bicep CLI was not available, so no template was compiled or linted, and the structural suites of `tests/infra/` were skipped (`not run`).** The Bicep modules are therefore **authored but unverified**; see "Not verified in this run".

## How to read this change

1. **Start with the contract**: `contracts/environment-profile/*.schema.json` (copied unchanged from `specs/011-azure-hosting-as-code/contracts/`) and `specs/011-azure-hosting-as-code/contracts/commands.md`.
2. **The check, in the order it runs**: `scripts/check-profile.ts` (the command) → `scripts/profile-check/check-profile.ts` (the order: shapes, schema, rules, placeholders, result) → `value-shapes.ts` (secret and identifier shapes, research R-10) → `schema-subset.ts` (the validator, ADR-004) → `rules.ts` (one function per cross-field rule; read the list `RULES` at the bottom first). `types.ts` holds the reason codes in one spelling.
3. **The describe step**: `scripts/hosting/describe-hosting.ts` (refusals, the Bicep check, the write) and `build-parameters.ts` (profile + references + artefacts → parameters). The Bicep CLI sits behind a small `Toolchain` interface so the unit tests need no CLI.
4. **The templates**: `infra/environment.bicep` and `infra/mock-hub.bicep` only compose; each kind of resource is one file in `infra/modules/`. Read `network.bicep` (the route list RT-01 to RT-13) and `component.bicep` (identity, key vault references, scale to zero) first.
5. **The tests**: `tests/unit/profile-check-*.test.ts` and `tests/unit/hosting-*.test.ts` show what a caller observes; `tests/fixtures/f011/` holds the synthetic profiles and `build-profile.ts` builds the unsafe ones in memory.
6. **Files outside the plan's structure** (mention in review): `docs/adr/`, `docs/runbook-f011.md`, `docs/release-notes/f-011.md` (the F-001 pattern); `scripts/profile-check/types.ts` and `infra/modules/private-endpoint.bicep` (small shared helpers); `pipeline/proposed/infra.yml` (see deviations); `tests/fixtures/f011/run-cli.ts`, `describe-helpers.ts`; `tests/infra/template-helpers.ts`, `compile-template.ts`.

## Plan documents updated

- `docs/architecture/architecture.md`, section 8 (T069): the budget currency sentence in flow F-5, and an "as built" paragraph after the trust boundaries. No other plan document was changed. G3 will report this file as stale; a person re-approves it at G5.

## Deviations and findings (for a person to decide)

| # | Finding | What I did | Needs |
|---|---|---|---|
| 1 | **T004 / TS-18 "every property has a description" cannot hold.** The approved schemas leave many properties without a `description` (for example `environment.name`, the result schema's `result`), and T008 requires copying them unchanged. | The test checks the strict ADR-004 keyword subset on all three schemas, byte equality with the approved files, that the profile schema and each of its top-level properties are described, and that the helper `findUndescribedProperties` names a bare property. It does not assert every nested property. | Product owner: add descriptions by a G3 change request, or relax TS-18 |
| 2 | **T068 file name.** `tests/integration/pipeline-security.test.ts` (F-001) forbids "azure" and "deploy" in `pipeline/proposed/ci.yml`; the Bicep download URL contains "Azure". | The `infra` job is in a separate file, `pipeline/proposed/infra.yml`. `ci.yml` is unchanged. | A person installs `infra.yml` under `.github/workflows/` (hand-off below) |
| 3 | **Tag exempt list (TS-36).** Three more template-declared resource types take no tag: `Microsoft.Network/privateDnsZones/A`, `Microsoft.Network/privateEndpoints/privateDnsZoneGroups` and `Microsoft.Resources/deployments` (module deployments). `Microsoft.KeyVault/vaults/privateEndpointConnections` is the vault twin of the listed Container Apps approval. | Added them to `EXEMPT_TYPES` in `tests/infra/hosting-template-tags.test.ts`, each with its reason. | Note to the standard's owner with FUP-01; S-01 confirms |
| 4 | **Budget currency.** An Azure budget has no currency property: the amount is in the billing account's currency, so "in AUD" (FR-015, D-19, TS-37) cannot be asserted in the template. | `budget.bicep` says so in a comment; the architecture note and README say AUD is confirmed at S-07. TS-37 checks category, monthly grain, 70% forecast, 90% actual, one budget. | Cost owner confirms the billing currency at S-07 |
| 5 | **Quickstart names a file that does not exist**: `tests/fixtures/f011/ust-internal.filled.profile.json` (section 1). | Not created (T003 lists the fixtures). `tests/fixtures/f011/ust-internal.profile.json` is the filled, accepted profile; TS-17 builds the filled proposed profile in memory. | Quickstart wording, at the next plan edit |
| 6 | **`hosting-describe` reads `infra/tooling.json` at run time**, so it must run from the repository root, like the other commands. | As F-001's tools. | None |
| 7 | **Private DNS zone counts** are per environment by the plan's table; `tests/infra/hosting-template-network.test.ts` checks the conditions that select them, not the evaluated counts (the compiled template keeps posture and kind as parameters). `tests/unit/cost-model-counts.test.ts` applies the plan's counting rule to the proposed profile (9 zones, 6 endpoints; 14 and 14 if all were private). | As described. | The deployment preview (S-01) confirms the real counts |
| 8 | **Test files the plan lists as one** were split (tasks notes): `hosting-template.test.ts` → `tests/infra/hosting-template-*.test.ts`; `hosting-parameters.test.ts` → `hosting-parameters`, `hosting-describe-cli`, `hosting-no-signin`, `hosting-no-environment-values` and `local-start-independence`. | As the tasks say. | None |
| 9 | **TS-24 role definition ids.** The six built-in role definition ids (Key Vault Secrets User, AcrPull, Reader, Log Analytics Reader, Contributor, Role Based Access Control Administrator) are GUIDs in the templates. They are platform constants, not environment values, so the GUID search allows exactly those six. | `tests/unit/hosting-no-environment-values.test.ts`. The ids are **Inferred** from memory of the Azure built-in roles; S-01 shows the role assignments. | Tech lead confirms the six ids |

## Test-first evidence

- **Observed failing before the code**: T004 to T007 (four files, module not found), T013 to T018 (most cases failed with no rules), T062 (profile file missing). T019: the first run failed on a too-large fixture (my test), then passed.
- **T063** is a guard test: it passed from the start, as the task says.
- **Not observed failing first**: T027 to T030 (the describe tests were first run after `build-parameters.ts` and `describe-hosting.ts` were written; five cases then failed for test-side reasons and were fixed), and every test of `tests/infra/` (skipped without the CLI).
- A test was never deleted, skipped or weakened to pass. Fixed in the tests themselves: `fakeToolchain(undefined)` took the default version (now `null` means "no CLI"); the performance fixture was over 256 KiB.

## Not verified in this run

| Item | Why | Who runs it |
|---|---|---|
| `bicep lint` on both entry templates (T061) | No Bicep CLI in this environment, and none may be downloaded (ADR-005) | A person: `npm run test:infra` with the pinned CLI |
| Every suite in `tests/infra/` (T032, T040 to T048) | Skipped by `describe.skipIf` when the pinned CLI is absent; reported `not run`. They were written without seeing compiled output, so expect some assertions to need adjusting on the first run (the structural shape of the compiled template is **Inferred**) | A person, with the CLI |
| `npm run lint` and `npm run type-check` | The scripts call `./node_modules/.bin/eslint` and `tsc`; this worktree has no `node_modules/.bin`, and `npx` was not permitted. I reviewed the types by hand (one real problem fixed in `rules.ts`) | A person, or CI |
| `gitleaks detect` (T071) | The command needs approval and was not run | A person, with the version recorded |
| Sandbox checks S-01 to S-10 | Need a tenant (below) | A person, G6 |

## T067 Sandbox checks a person must run (S-01 to S-10)

A mock and a structural test prove none of these. Pass and fail are those of `research.md` R-13.

| # | Check | Pass | Fail | By |
|---|---|---|---|---|
| S-01 | `what-if` for SIM-DEV from the filled profile. **Also confirms the tag exemption list** (deviation 3) **and the six role ids** (deviation 9). It is **the only step that catches a registry size that cannot take a private route**: no rule checks it | Only the plan's resource types; every location one of the four Australian regions, or `global` for private DNS zones only | Any other type or location | Platform owner |
| S-02 | The entry point refuses TLS 1.0 and 1.1 | Handshake below 1.2 fails | Succeeds | Security lead |
| S-03 | The web app's content security policy header passes through the entry point | Present and equal | Missing or changed | Security lead |
| S-04 | Nothing but the entry point answers from the internet, **including the mock hub** | Direct requests to each container app and the hub fail | Any answers | Security lead |
| S-05 | A SIM-DEV component reaches the mock hub through its private endpoint and reads the mock key | Call and key read succeed, not over a public route | Fails, or public | Platform owner |
| S-06 | Replicas are 0 outside working hours | 0 | Running | Platform owner |
| S-07 | Budget alerts at 70% and 90% reach the recipients; **the budget's currency is AUD** | Test alert received; AUD | Not received, or another currency | Cost owner |
| S-08 | Redeploy SIM-DEV into its recovery region from the same code and profile; time it against four hours | Succeeds with only the region and names changed | Code change needed | Platform owner |
| S-09 | Private DNS zone location, the default-domain zone, the gateway's backend health and the Container Apps inbound private endpoint, **and the hub link** (the two endpoints are manual, so the hub approves them) | As inferred in R-06, R-07, R-14 | Different: the plan returns to G3 | Platform owner |
| S-10 | Only RT-02 and RT-09 are the platform routes the gateway and the Container Apps environment need | Both stay healthy with only the listed routes | A further route is needed | Security lead |

The profile check cannot see service availability in a region, subscription quota, or the value behind a reference. **S-04 and S-05 for the hub** are the hub-specific checks.

## T068 Hand-off: the `infra` job

`pipeline/proposed/infra.yml` has one job, `infra` (Node from `.nvmrc`, the pinned Bicep CLI from `infra/tooling.json`, `npm ci`, `npm run test:infra`). It uses no secret and no sign-in. A person installs it as `.github/workflows/infra.yml` and adds `infra` to the required checks. The YAML was not parsed by a tool in this run (**not run**); `npm run test` includes the layout test, which passes.

## T071 Security: threats, controls and what was seen

Result: **Observed** = the test passed in this run; **not run** = depends on the Bicep CLI or a sandbox.

| Threat | Control | Test | Result |
|---|---|---|---|
| T-01 region outside Australia | Region rule; `check_residency.py` | TS-01 to TS-03 (`profile-check-regions`); S-01 | Tests **Observed** (24 cases, every listed region in every region field); residency **Observed** passed; S-01 not run |
| T-02 output echoes a secret | Shapes first; value only for regions | TS-04, TS-09, TS-14 | **Observed** |
| T-03 real identifier committed | Named references; shapes | TS-09, TS-14, TS-15; gitleaks | Tests **Observed**; gitleaks not run |
| T-04 references file in the repository | `--out` inside the repository refused; `.hosting/` ignored | TS-42 (`hosting-no-signin`) | **Observed** |
| T-05 hub reachable or shipped | No public IP; client refusal | TS-05, TS-22 (unit); TS-33 (infra); S-04 | Unit **Observed**; TS-33 and S-04 not run |
| T-06 deploying identity reaches another environment | Own-group scope; condition | TS-34, TS-35 (infra) | Not run |
| T-07 secret in a setting | Key vault references | TS-26 (infra) | Not run |
| T-08 standing write access | Read roles only | TS-32 (infra) | Not run |
| T-09 weak TLS or CSP removed | TLS policy; no rewrite | TS-29 (infra); S-02, S-03 | Not run |
| T-10 unlisted route | Deny-all last; route list | TS-30 (infra); S-10 | Not run |
| T-11 mock key scope | G-07 on the secret | TS-27 (infra) | Not run |
| T-12 events mixed between environments | Own workspace | TS-39 (infra), TS-43 (unit) | TS-43 **Observed**; TS-39 not run |
| T-13 cost runaway | Budget; scale to zero | TS-37, TS-38 (infra); S-06, S-07 | Not run |
| T-14 huge or nested file | 256 KiB and 64-level limits | TS-19 (`profile-check-performance`) | **Observed** |
| T-15 registry module | No `br:` or `ts:` reference | TS-24 (`hosting-no-environment-values`) | **Observed** |
| T-16 deploying identity misused | Service principal; condition | TS-34 (infra), TS-47 (unit and infra) | Unit part **Observed**; infra not run |
| T-17 certificate | Two-pass flow | TS-44 (`hosting-describe-cli`) | **Observed** (parameters); the template side is not run |
| T-18 recovery clash | Recovery names; `resource-name-shared` | TS-11, TS-31 | **Observed** |
| P-01 alerts to a person | Recipients are named references | TS-09; S-07 | TS-09 **Observed**; S-07 not run |
| P-02 tag names a person | `plainLabel`; mailbox shape refused | TS-14 | **Observed** |
| P-03 personal content in logs | Components' own features | Per component | Not applicable here |
| P-04 who reads security events | `securityReaders` only | TS-32 (infra) | Not run |

`gitleaks detect --source . --config .gitleaks.toml --no-banner`: **not run** (needed approval). The repository's own F-001 scan (`tests/security/foundation-scan.test.ts`) **Observed** passed after four lines of mine were changed so that no file holds a secret-shaped text.

## T072 Residency and Graph scopes

- `python3 governance/scripts/check_residency.py`: **Observed** `RESIDENCY CHECK PASSED: 0 region problem(s), 12 unrecorded location(s)` (the 12 warnings are catalogue entries from earlier features).
- `python3 governance/scripts/check_graph_scopes.py`: **Observed** `GRAPH SCOPE CHECK PASSED: 0 problem(s)`. This feature adds no Graph scope.

## T073 Observability

Budget alerts are tested by TS-37 (infra), diagnostic settings by TS-39 (infra) and probes by TS-40 (infra): all three are written and **not run**. Correlation IDs, application logs and the sending of security events to CON-13 are the components' features (F-008 for CON-13); the hosting passes the destination as the setting `SECURITY_EVENT_DESTINATION`.

## T074 NFR verification (nfr-verification-plan.md)

| NFR | Evidence in this session |
|---|---|
| NFR-ARC-02, NFR-AVL-12 | TS-01 to TS-03, TS-31 **Observed**; `check_residency.py` **Observed**; S-01, S-08 not run |
| NFR-ARC-03 | TS-22 **Observed**; TS-41 not run |
| NFR-ARC-04 | TS-07, TS-11 **Observed**; TS-25 not run |
| NFR-ARC-05 | Not applicable here: the pipeline is the deployment feature's (D-03) |
| NFR-ARC-10 | TS-21, TS-24 **Observed** |
| NFR-ARC-11 | TS-26 not run; no web app code changed (**Observed**: `git status`) |
| NFR-ARC-12 | TS-41 not run; the storage inventory is a plan statement |
| NFR-AVL-04 | TS-31 **Observed** (same template, recovery names); S-08 not run |
| NFR-SEC-A05, A13 | TS-32, TS-34 not run; TS-47 unit **Observed** |
| NFR-SEC-A06 | TS-04 **Observed**; TS-26, TS-27 not run |
| NFR-SEC-D01, D08 | TS-29 not run; S-02, S-03 not run |
| NFR-SEC-D07 | TS-14 **Observed**; fixtures use all-zero identifiers and `example.invalid` only |
| NFR-SEC-L02 | TS-39 not run |
| NFR-SEC-N01, N02 | TS-28, TS-30, TS-33 not run; S-04, S-10 not run |
| NFR-LIC-02, 03 | `tests/unit/cost-model-counts.test.ts` **Observed** (owner named, both postures, counts follow the plan's rule). The cost model is reviewed at G3 |
| NFR-LIC-04 | TS-37 not run; S-07 not run |
| NFR-INT-10 | TS-05, TS-22 **Observed** |
| PF-01 | TS-19 **Observed** (a nearly 256 KiB profile in well under 5 s) |

## T075 Evidence for SC-007 (no sign-in, no `az`, nothing under `environments/`)

- `git diff --name-only main...HEAD` was run: it lists many paths under `.claude/` and `governance/`, because this branch carries earlier commits (the baseline, skills and hooks) that are not in `main`. **That list is not this run's change set**, so it cannot serve as the evidence T075 asks for.
- **This run's change set** (`git status --short`, **Observed**): modified `.gitignore`, `docs/architecture/architecture.md`, `package.json`; new files under `contracts/environment-profile/`, `docs/`, `infra/`, `pipeline/proposed/`, `scripts/`, `tests/` and `specs/011-azure-hosting-as-code/`. **No path under `environments/`, `.github/` or `.claude/`.** Under `governance/` the only paths are `approvals/011-azure-hosting-as-code/` and `packs/011-azure-hosting-as-code/`, both already untracked when the run started (earlier stages), plus the G5 pack written here as the A6 rules require.
- No `az` call: `tests/unit/hosting-no-signin.test.ts` **Observed** passed for every file under `scripts/`. No sign-in: nothing in this run signed in.

## T078 Checks run in this session

| Check | Result |
|---|---|
| `npm run build` | **Observed** passed (`foundation: all placeholders build-accepted`) |
| `npm run test` | **Observed** 439 passed, 68 skipped (the `tests/infra/` suites), 0 failed |
| `npm run lint` | **not run**: no `node_modules/.bin` in this worktree |
| `npm run type-check` | **not run**: same reason |
| `npm run test:infra` | **not run**: no Bicep CLI |
| gitleaks | **not run**: needed approval |
| `check_residency.py` | **Observed** passed |
| `check_graph_scopes.py` | **Observed** passed |

## T079 Traceability

`python3 governance/scripts/check_traceability.py --feature 011 --stage tasks`: **Observed** `TRACEABILITY PASSED`.
`--stage implement`: first run failed with 15 requirement IDs that no test cited; I added the IDs to the headers of the tests that cover them and wrote `cost-model-counts.test.ts`; second run **Observed** `TRACEABILITY PASSED`. Several of those IDs are cited only by `tests/infra/` suites that are skipped here, so "has a test" there means written, not run.

## Tasks not ticked, and why

31 of the 79 tasks are **not ticked**; the rest are ticked because the work was done and its test or record was observed.

| Not ticked | Why |
|---|---|
| T032, T035 to T061 | The Bicep templates and their structural tests are written. Each is done only when its test passes, and no test of `tests/infra/` could run without the Bicep CLI. T061 is the CLI run itself |
| T068 | The `infra` job is written (`pipeline/proposed/infra.yml`, deviation 2) but its "YAML parses" check was not run |
| T071 | The gitleaks run was not made, so "gitleaks reports no finding" is unmet; the threat table is recorded |
| T075 | The evidence is recorded, but its criterion ("the listed paths contain none of those folders") is not met literally: the branch's earlier commits and the untracked approval and pack folders sit under `governance/` and `.claude/` |

T066, T067, T072 to T074, T078 and T079 are ticked because they record what was and was not run, with the reason; none of them claims a check that did not run.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/011-azure-hosting-as-code/tasks.md` | G4 | Not hashed here (see the G4 pack) |
| `specs/011-azure-hosting-as-code/plan.md` | G3 plan, 2026-12-01 | `8aff682d212a` |
| `specs/011-azure-hosting-as-code/data-model.md` | G3 plan, 2026-12-01 | `a02a6b88ef1d` |
| `specs/011-azure-hosting-as-code/test-strategy.md` | G3 plan, 2026-12-01 | `39d73923039b` |
| `specs/011-azure-hosting-as-code/contracts/commands.md` | G3 plan, 2026-12-01 | `f3b2230153a5` |
| `prompts/implement-guardrails.md`, `prompts/author-self-check.md` | Repository | Not hashed |
