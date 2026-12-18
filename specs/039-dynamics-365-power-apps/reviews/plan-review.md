# Independent review: plan gate

Pass: 1

Blocking findings: 1

Reviewed against E02 and E03 and the plan items of `prompts/author-self-check.md`. Evidence labels: **Observed** = I read or ran it in this session; **Inferred** = reasoned.

**First item: what changed in the spec.** Nothing. `spec.md` hashes to `8e0acd978bf1`, the G2-approved value (**Observed**), and `check_gate.py --feature 039 --gate G2` passes (**Observed**). I relied on that record. G2 is not stale. `checklists/spec-changes.md` correctly lists no change.

## Blocking
- `plan.md` "Decisions and waivers" DEC-F039-13; `ADR-F039-03` Decision and Open; `threat-model.md` S-03 and Residual risk; `contracts/f039-bff.openapi.yaml` description (2) and `securitySchemes`: the caller-application rule fails open. Only a token whose `azp` is in `CON20_POWER_APP_CLIENT_IDS` is classed `power-app` and refused on web routes. Any other `azp` is `unknown` and keeps full web-route access (**Observed**: plan says "`unknown` callers keep today's access"). S-03 is rated High and is the control for Q8 and FR-006 (a Power App never gets `restricted` or `opinion` content). Failure scenario: a second Power App, a renamed app registration, or an empty or mistyped list. That app's token is `unknown`, so it can call `/api/v1/register/*` and `/api/v1/dynamics/*` and receive what Q8 forbids for a cleared user. T-CALLER-01 passes anyway, because it only tries tokens classed `power-app`. This contradicts P7 (fail closed; "unknown class or sensitivity is dropped"), which the plan applies everywhere else. The plan's reason for deferring it ("it touches every route") also applies to the `power-app` refusal that the plan already adds on every route. DEC-F039-13 is open at G3 with the security lead as owner, so the approver must decide it. Fix: make web routes and the Dynamics routes accept only `web-app`. Refuse `unknown` and `power-app` with `caller_not_allowed_on_route`. Add a test that an `unknown` `azp` gets 403 on every web route, and update the ADR, the contract, the threat model and the architecture §32. If you keep (a) instead, record the accepted residual risk with the security lead's name in `threat-model.md`, and change S-03 and F-1 so they no longer say the control holds.

## Worth fixing
- `governance/packs/039-dynamics-365-power-apps/G3-pack.md` §3 says "The one direct call is checked against NFR-INT-06". `plan.md` "Direct calls (NFR-INT-06)" says there are none. Fix: change the pack to "no direct call".
- `plan.md` Constitution Check P3 says "PASS (E06 reviews)". E06 is the code review and cannot have run at plan stage. The post-design note lists E06 as not run. Fix: make P3's status "PASS at plan; E06 at G5".
- `contracts/f039-bff.openapi.yaml` `AppActionReply.items.items` is an open object (`propertyNames` pattern, `maxProperties: 40`). The "no undeclared properties" rule depends on a contract test that compares names to the canonical model (T-CTR-03). That is acceptable, but the contract alone cannot refuse an undeclared field. Fix: either generate the per-action item schemas with `additionalProperties: false` at build, or say in the contract that T-CTR-03 is the only check.
- `contracts/f039-bff.openapi.yaml` Dynamics routes: the `403` responses have no description. Say which causes give 403: `power-app` caller, or the target refusing the user. The disabled connector is 503.
- `plan.md` P5 and DEC-F039-17: contract lint is not run (Spectral absent). This is reported honestly and P5 is not marked passed. The approver should know the contracts reach G3 unlinted.
- `plan.md` DEC-F039-07: handed-on identifiers are in memory only. After a restart every submission is handed on again, which breaks FR-008 in any hosted run. It is correctly deferred, owned and gated "before any hosted run". Keep that gate visible in the G3 pack.
- `plan.md` P7 / DEC-F039-03: the test-only catalogue view is gated on `NODE_ENV=test`, which is an environment variable. The threat model says the view is "never read from the environment". Say in T-TOV-01 that the entry is passed only as a code argument and that `NODE_ENV` is a second guard, not the source.
- E12 (connector review) has not been run. The plan says so. This review checked the touchpoints, mocks and contract files for E02 check 7 only.

## Checked and found sound
- E02-1: all 35 FRs and SC-001 to SC-008 are mapped to a component and a named test. Every T-id in the plan's map appears in `test-strategy.md` (**Inferred** from reading both; I did not mechanically diff them).
- E02-2: the Constitution Check lists P1 to P21, each with a gate-catalogue control or "No catalogue control". Conditions and not-run items are stated, and nothing is passed by narrative. No waiver is needed.
- E02-3 and E02-10: Dynamics 365, Power Pages and Power Apps are radar `trial` / `proposed` (**Observed**, `technology-radar.yaml` lines 51 to 53). ADR-F039-01 to 04 exist with real options. No package is added.
- E02-4: cost, run and rollback are stated. Run cost is zero with the reason. LIC-013 and LIC-002 exist in the register (**Observed**). Rollback is a revert with no migration.
- E02-6 and E02-11: `docs/architecture/architecture.md` §32 and seven §3 rows are added (166 lines, **Observed** in `git diff --stat`). They hold context, containers, four trust boundaries and sequences with failure paths. The pack hashes for `plan.md`, `threat-model.md`, the BFF contract, `test-strategy.md` and `architecture.md` match the files (**Observed**).
- E02-7: each touchpoint names its connector, pattern, IA-01 row, mock, sandbox and contract. A connector spec and a mock spec exist for each of CON-19, CON-20 and CON-21. No direct call.
- E02-8 and E02-9: no business record is stored. Every component has a processing location. The SYS-015 and SYS-019 placeholders are never read as Australia. This matches the catalogue (**Observed**: `data_classes: []`, `<must be Australia>`, SYS-024 "Australia geography").
- OI-01: the plan carries it as open under DEC-F039-F042-FAIL-CLOSED (**Observed** in `DECISIONS.md`). It builds fail-closed, with the switch-over tests per system and a plan for OI-01 closing with nothing approved. This settles the old G2 "do not start" condition, so it is not raised again.
- E03: STRIDE and LINDDUN tables cover every element, each with a control and a pass/fail test. Service identity use is listed once (CON-21, read on one table, refused to user tokens). CON-19 and CON-20 act as the user. No Graph scope is added. The browser holds no secret. The mocks are test-only and are not imported by product code. Auth is checked on the server on every route, with refusal tests T-CALLER-01 to 05.
- Plan claims checked in the code: `azp` is absent from `services/bff/src/auth/*` (**Observed**). The identity mock stamps `settings.webClientId` (`mocks/identity/token-claims.ts:54`). CON-23's `catalogueDataClasses` and `catalogueResidency` exist (`connectors/saas-product/settings.ts:111,116`). `SEEDS_WITH_THEIR_OWN_PART` has the eight names the plan lists. `isRingFenced` is not exported today. Pack version is 2.31.0.
- Contract completeness: the BFF contract declares 400, 401, 403, 429 (with `Retry-After`) and 502, 503, 504 where relevant. It has input limits, `additionalProperties: false` on its reply schemas, `x-data-class` throughout, and `Cache-Control: no-store`.

## Assumed defaults for the approver (not blocking)

| Item | Default in the plan | Note |
|---|---|---|
| DEC-F039-06 | Four F-014 reads offered to a Power App | Q3 option A already decided |
| DEC-F039-07 | Handed-on store in memory | Hosted store decided before any hosted run |
| DEC-F039-08 | Pack version is the next free minor at merge | Product owner reviews the seeds |
| DEC-F039-11, -15 | Test-only limits; ports 3455 to 3457 | Real values before sandbox |
| DEC-F039-14 | Per-user limit for Power App callers before sandbox | Open, gated |
| DEC-F039-12 | Vendor facts marked [Confirm], including the `azp` claim name | A person checks before the first sandbox run |
| CR-F039-01 to 06 | Change requests to F-002, F-003, F-004, F-006, F-008, F-012, F-013, F-041 and F-043 | The approver confirms them at G3; F-004's G3 shows stale until re-approved at the code gate |

Verdict: not ready until the one blocking finding is decided. Nothing else stops approval.
