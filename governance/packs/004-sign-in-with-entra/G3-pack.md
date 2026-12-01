# Needs input — F-004 Gate G3 Pack (Sign-in with Entra ID), after feedback #1

Prepared by the agent for human review. This pack replaces the first G3 pack. The product owner's decisions
of 2026-12-01 (`review/plan-feedback-1.md`) are applied, the independent review's findings (`reviews/plan-review.md`,
pass 1: 8 blocking, 16 worth fixing) are applied, and the hashes below are of the files as they stand now.
Needs input because a few G3 decisions are still open (section 5), and because the register entries (O-01) can
only be added by a person.

## 1. What you are approving

The spec changed (FR-037 and SC-012 are new; FR-009, FR-011, FR-012, FR-014, FR-017, FR-033 and four scenarios
were reworded; `checklists/spec-changes.md` rows 4 to 15), so **G2 is stale and the spec is re-approved here**.

| Artifact | SHA-256 |
|---|---|
| `specs/004-sign-in-with-entra/spec.md` (re-approval) | `e47ecd0ebdc5fa943cd2ca9518f1b0ca99b0d0c8a83be48820588dcd5d5ba189` |
| `specs/004-sign-in-with-entra/plan.md` | `dba33ee824d65294998090ebf7bc848832de136e556dce7cb78ce64e591679ab` |
| `specs/004-sign-in-with-entra/research.md` | `d91e6c313e02c3800a1a9ee7ddae4043d6321468da029cfac0b1e51b70b0b541` |
| `specs/004-sign-in-with-entra/data-model.md` | `98b979e98d495c3c37bf58b528d0b247a0d5be8311d799c58d85281f962c2d10` |
| `specs/004-sign-in-with-entra/quickstart.md` | `ba6fbe6a02cc61663c94fac5262d012cff1f2ad4d68c7e9465223648abe42875` |
| `specs/004-sign-in-with-entra/contracts/bff-auth.openapi.yaml` | `2a506a7c8a3e6d464cde7110ea2852844fd412f50a96dc3bc673e9dd05b6195c` |
| `specs/004-sign-in-with-entra/contracts/identity-mock.openapi.yaml` | `370943485cfcfcb64ae567f2a4b3f309c99ac9215a0947a81b78c69824258329` |
| `specs/004-sign-in-with-entra/contracts/environment-profile.schema.json` | `e6deb7bba32cb6ad034e4fcbeb7375fd62c751c700e9ec4e3bd77ea65875f0f0` |
| `specs/004-sign-in-with-entra/contracts/identity-seed.schema.json` | `f923ceb2f635fadcf5058e6bb32cc7c6b516905ae24c4369fc49602443586627` |
| `specs/004-sign-in-with-entra/contracts/identity-answer-key.schema.json` | `0f33615b874199be106fac44eff0f7b54cba4814e00326e85eea261173795626` |
| `specs/004-sign-in-with-entra/contracts/invented-names.schema.json` (unchanged) | `c20b3dd81da1a0b2f4b999cf41752bf0691e70500b238466e04ca8a5062f4dc0` |
| `specs/004-sign-in-with-entra/architecture/ADR-001-backend-runtime-and-token-validation.md` | `38c8be9e9b381d373e40dd45027371eedd86497261ae6193419a3cdf2737d7cd` |
| `specs/004-sign-in-with-entra/architecture/ADR-002-identity-mock-tokens-and-local-tls.md` (unchanged) | `5219d10af8b0bbdd2c88064298d3a4092c93a07661da7686237c49825a36b202` |
| `specs/004-sign-in-with-entra/architecture/ADR-003-con-01-directory-permission.md` | `07c2c0b75b06f2fc892ca94e8ff93b916ad801a26fee4c5997864b0399bdabf3` |
| `specs/004-sign-in-with-entra/architecture/ADR-004-web-app-sign-in-stack.md` | `6d3cd0ac9852a4ad666564e5418f634f4acfe7062f027d28c15648446db95e87` |
| `specs/004-sign-in-with-entra/connector-specification-con-01.md` (D11) | `741308140701132a3cc2b260f2e8fbd07da68d0d6c32015159bc304973a8d140` |
| `specs/004-sign-in-with-entra/mock-specification-identity.md` (D15) | `67eda0b535e1488837bc7cd3bfcd5ad12c0287dfee97f7d60760358c80886598` |
| `specs/004-sign-in-with-entra/threat-model.md` (D04) | `bfc4ec6dd53b01ee7f4d6b19ea2746ea4a5336f828f1efeff8cc2a7f17c8b35e` |
| `specs/004-sign-in-with-entra/nfr-verification-plan.md` (D05) | `7709e6de29078f928f3996b07c0d90b5f0c6a942bafd80c1dc7ea21dbd5c1e00` |
| `specs/004-sign-in-with-entra/test-strategy.md` (D07) | `46dfd893b5ad2dc6a7c90918b4b16a9c76de3dcc6b9097daf2421212fb7b7b3e` |
| `specs/004-sign-in-with-entra/cost-model.md` (D13) | `62311d8a3054e3f2595ec8d11403e596066e2ba082d101854ecfb2ca11d27c54` |
| `specs/004-sign-in-with-entra/privacy-assessment.md` (D12, short) | `463344f5225fc2e5c1943f2b777a54d41aa7b3881a3581d7d9abd026f2ed95ca` |
| `specs/004-sign-in-with-entra/ring-fencing-residency.md` (D14) | `557f9b32e3be9ac1f987c78b02fbde918d826881ffb0c355e68d6a2aaa045965` |
| `docs/architecture/architecture.md` (proposed change: F-004 section) | `79074f0dcbb1c88a658702358fff1412e4e9a204cc6bf1354dd5dfd2123dc7e4` |
| `specs/004-sign-in-with-entra/checklists/requirements-quality.md` (evidence only; 44 of 44 ticked) | `e929afcc647b59e42576602977fdbc6383176f90dcfdaa27e64c9a42d8934ff8` |
| `specs/004-sign-in-with-entra/checklists/spec-changes.md` (the G2 change requests to re-approve) | `77a43f3e8d9cc753ed09e88dd7fcdc6678a4b24c0031c41c6de2ce8a1b4cef67` |
| `specs/004-sign-in-with-entra/checklists/open-items.md` (3 follow-up actions) | `2bd2ad8356083fc83f15cf6c8dca0ddb1f99b3c26502ba8eb037d20db4defaf6` |

## 2. Summary in five lines

1. The web app signs users in with MSAL (code flow with PKCE), requesting `openid`, `profile` and `access_as_user` only (no `User.Read`). This is the only direct call, listed under SIM-DIR-01.
2. The backend creates the request identifier first, rate limits `/api/*`, refuses a mock token outside simulated mode **before** any signature check, then checks signature, issuer, audience, expiry and scope, refuses a guest account (new FR-037), and accepts only an account in a hub group. It returns only the caller's own identity (`GET /api/me`).
3. CON-01 reads users, groups and members read-only as the service with one permission, `Directory.Read.All` (the narrower pair is a change before any client deployment). In F-004 only tests call it; F-009 adds the scheduled caller.
4. The identity mock serves the same OIDC and Graph paths as Entra ID, holds two tenants (Evo-Sim, Gov-Sim), and can issue test tokens with no scope, no groups claim or a guest marking, so every refusal has a test.
5. The seed is generated by script (45 + 25 accounts, 12 groups, labels read from the baseline tables); the loader refuses it until a person has recorded a review record under `governance/approvals/`.

## 3. Trace coverage

FR-001 to FR-037, NFR-001 to NFR-004 and SC-001 to SC-012 each map to a plan section and a contract or design file (plan.md "Requirements traceability") and to a test in test-strategy.md. Known gaps, all decided: FR-017/IT-47 is proved in two segments, and the full chain is F-005's (spec reworded). The sandbox halves of SC-002, SC-009, IT-01 and IT-115 are run by a person (F-036). The guest check relies on the optional claim `acct`, confirmed in sandbox (DG-15).

## 4. Review results

**Reviewer feedback #1 (product owner, 2026-12-01):** all 16 open checklist decisions answered and applied. Each is recorded in plan.md "Decisions for G3" (DG-01 to DG-25, with owner and date), ticked in `requirements-quality.md`, and, where the spec changed, listed in `spec-changes.md`.

| Feedback | Where applied |
|---|---|
| CHK001 option C: `Directory.Read.All`; pair later | FR-012, spec "Proposed entry", ADR-003, connector spec §4, mock role, T-17 |
| CHK002 option A: two segments | FR-017, Story 4 scenario 4, plan, R-16, test-strategy |
| CHK003 option A: circuit open period | FR-014, Story 3 scenario 6, R-11, data model, connector spec §6, fault test |
| CHK005 option A: approval record, loader check | FR-033, Story 5 scenario 10, plan "Review before use", data model `DirectoryGenerationLog`, `seed-review-check.ts`, T-30 |
| CHK012 option A: no `User.Read` | FR-012, O-01, plan, ADR-004, web bundle test |
| CHK013 option A: guest refused | FR-037, Story 2 scenario 12, SC-012, `guest_account`, plan step 7, T-29, `guestAccount` override |
| CHK015 A, CHK016 A, CHK017 A | FR-009 (idle), plan "Web app design", threat model residual risk, mock token lifetime |
| CHK020 option A | FR-011, plan "What each sign-in outcome means", mock request log |
| CHK022 A, CHK025 B, CHK026 A | plan CON-01 design, DG-23 (`backend.rateLimit`), DG-24 |
| CHK042 option B | known limit in plan and `ring-fencing-residency.md` |
| CHK043 option B, CHK044 B and C | terms defined in the spec; `open-items.md`; plan DG-07, DG-11 |
| Package versions and licences | plan "New packages and licences" (15 packages) |

**Independent review (pass 1), blocking findings (8) and fixes:**

| # | Finding | Fix |
|---|---|---|
| 1 | Mode guard after signature check made `mock_token_refused` unreachable | Moved before the signature, reading only unverified header and claim; plan step 4, refusal table, T-05, `auth-decision.test.ts` |
| 2 | No way to issue tokens with no scope or no `groups` claim | `omitScope`, `omitGroupsClaim` (and `guestAccount`) on `TestTokenRequest`; R-09; test strategy |
| 3 | Profile schema gaps | Loopback refusal on all four address fields (`localhost`, `127.x`, `[::1]`, `0.0.0.0`); `simulated` refused in a `client` environment; `backend.rateLimit`; `timeLimitSeconds` check stated as a loader check with a test |
| 4 | Agent-written group names and job titles | Derived from SIM 6.2 and SYN 5.3 table cells by `directory-labels.ts`; groups `SIM <persona>` and `SIM Others` |
| 5 | Other review items (the 16 "worth fixing") | The paragraph below |
| 6 | Hashes and counts | This pack |

The review's other six blocking findings (the permission count, the failure period, the request identifier chain, the sign-in log, the review record and guest accounts) are CHK001, CHK003, CHK002, CHK020, CHK005 and CHK013, fixed by the decisions in the first table.

**Worth fixing, all applied:** current spec hash cited everywhere; every open decision in one table; GTE-SEC-03 added to P6; request identifier created first and `X-Request-Id` on 400 and 429; `/health/*` declares no 429 and is not rate limited; parity contract uses real Graph shapes and CON-01 skips and counts non-user members; SC-001 test drives authorize, `submitSignIn`, `redeemToken`; T-11 criterion fixed; unknown-`kid` refetch cool-down (T-28, `identity.keyRefetchCooldownSeconds`); copied-token residual risk; "other-sim tenants" removed from architecture.md and its plan hash given; package versions and licences; metadata-class assumption is its own decision (DG-25); known limit for the residency check; E09 labels derived from baseline text.

**Independent re-review**: not run after these fixes. The agent has not arranged its own review (A1 rule 11). Required before approval: E02, E03, E04, E07, E12, E14, E13 and E09 (DG-14), by the independent reviewer.

## 5. Decisions still open (owners)

| ID | Decision | Owner | By |
|---|---|---|---|
| O-01 | Add the register entries `Directory.Read.All` (approved for the UST pilot environment) and approve `access_as_user`. **`check_graph_scopes.py` fails on unapproved scopes once code names them, so no task may write a scope before this** | Security lead | Before G4 |
| DG-03 | P-06: log the directory object ID as a record identifier | Security lead | G3 |
| DG-05 | CON-01 rate limit (10/s proposed), dated against Microsoft guidance | Tech lead | G4 |
| DG-06 | P-05/P-08: six storyline accounts, connections manager as the no-hub-group account, 12 groups | Product owner | G3 |
| DG-07 | The invented name list (≥70 given, ≥70 family names); tasks for FR-024 to FR-033 are ordered last | Product owner | Before G4 |
| DG-08 | UST simulated profile in `environments/` (human-owned) | Tech lead | Before G4 |
| DG-10 | O-02: SYS-001 residency recorded in the catalogue (known limit until then) | Architect | G3 |
| DG-11 | Glossary entries for the four terms (defined in the spec for now) | Glossary owners | Before G5 |
| DG-12 | A-02 (what "valid" means) and P-02 (permitted viewers) | Security lead | G3 |
| DG-13 | Local TLS via `openssl` into git-ignored `.local/tls/` | Tech lead | G3 |
| DG-14 | E09 short check | Independent reviewer | Before G3 approval |
| DG-15 | Sandbox: group claim `ApplicationGroup` and optional claim `acct` on the hub app registration | Security lead (person runs sandbox) | F-036 |
| DG-25 | Metadata classes allowed to any approved target (needed for the request identifier to reach the target) | Security lead | G3 |

Decided at feedback #1 (not repeated here): DG-01, DG-02 (the choice), DG-04, DG-09, DG-16 to DG-24.

## 6. Changes since last submission

First G3 submission was rejected with feedback #1. Edited in place: the spec, plan, research, data model, quickstart, the contracts above, ADR-001, ADR-003, ADR-004, the connector and mock specifications, the threat model (T-05, T-09, T-11, T-17 changed; T-28 to T-30 and two residual risks added), test strategy, NFR plan, cost model, privacy assessment, ring-fencing note, `docs/architecture/architecture.md`, and the checklists. `review/impact.md` lists downstream effects; no tasks or analysis exist yet. No F-002 or F-003 spec artefact was edited. No human-owned file was edited.

## 7. Agent self-check

- Observed (this session): `check_graph_scopes.py` passed (0 problems); `check_residency.py` passed (0 region problems, 12 unrecorded locations, SYS-001 among them); the three JSON schemas edited parse (`jq empty`).
- Not run: `check_gate.py` (the feedback instruction says not to run the gate check first; G2 is expected to be stale because the spec changed); the YAML contracts were not machine-parsed (the command needed approval) and Spectral lint has not run; no code exists to build, test or lint at this stage.
- No human-owned file was edited. No stop event. INJECTION-SUSPECT: none.

## 8. Recommendation (agent's, not a decision)

Decide DG-03, DG-06, DG-12, DG-13 and DG-25, record DG-10, have the independent reviewer re-run E02, E03 and E09 against the files in section 1, then approve G3 (and the re-approved spec) with conditions: O-01, DG-07 and DG-08 done before G4, DG-05 at G4, DG-11 and the lock-file review by G5.

Waiting for human decision on G3.
