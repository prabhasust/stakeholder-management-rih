# G3 pack — 011-azure-hosting-as-code — prepared by agent for human review

**Ready for review.** This is the second G3 submission, after `review/plan-feedback-1.md`. Every
decision in that feedback is applied. Nothing blocks the G3 decision. Unit prices (PD-01) are a
follow-up before the deployment feature's plan gate, not a condition of this gate, and nothing is
deployed before then.

## 1. What you are approving

Hashes computed with `shasum -a 256` on 2026-12-01 after the last edit in this round.

| File | SHA-256 |
|---|---|
| `specs/011-azure-hosting-as-code/spec.md` (edited after G2; re-approved at this gate) | `9847645c67e248e027eb99531abf740817320fa87b35928605c2e04df020d8b6` |
| `specs/011-azure-hosting-as-code/plan.md` | `8aff682d212a9ef62d4a7f0eac8df96ec4efee98e48a94e9eca72d463ddfffe6` |
| `specs/011-azure-hosting-as-code/research.md` | `44ef86f88de0add3404b2ee92ad9e9fb76e74b5eefb0b38a58c61f64b093aaa8` |
| `specs/011-azure-hosting-as-code/data-model.md` | `a02a6b88ef1d9b264c35d7ada20084d7abb087f69d0708c33f59840511122891` |
| `specs/011-azure-hosting-as-code/quickstart.md` | `7b4c435c205419f927fb8656e9523b86615f6d640919bc3fad07f53a66585e93` |
| `specs/011-azure-hosting-as-code/contracts/environment-profile.schema.json` | `83b70a1ab2c23b32bb228f4f5980b7eb60e08357e1ec5251915261e7aacb4b44` |
| `specs/011-azure-hosting-as-code/contracts/profile-check-result.schema.json` | `3a4aba1de3b94f54bfc1fbd2fefc651cca1188f6631d7ae10428d4870c532a4e` |
| `specs/011-azure-hosting-as-code/contracts/deploy-time-references.schema.json` | `bce1a52dbddf46f6f9d78a7132ab313993b893f24534750ebcb4de88238663f7` |
| `specs/011-azure-hosting-as-code/contracts/commands.md` | `f3b2230153a5472f6453db6eacfa06b81fee2456d17cf332736209f4fa34820f` |
| `specs/011-azure-hosting-as-code/architecture/architecture.md` | `45dd80aaa3ff44a73321855e209c3a74b0ace973256561dd04ea7a7fbaeb8854` |
| `specs/011-azure-hosting-as-code/architecture/ADR-001-container-apps-hosting.md` | `3457eddb1d2fde4c053b233a86dcd61ce32f614bd6819563d3d70e457be8f363` |
| `specs/011-azure-hosting-as-code/architecture/ADR-002-regional-application-gateway-entry-point.md` | `9a5ad33e8d1f355e9e819ebc629faa1bccc45596180108240e4d4ce392f7e8ce` |
| `specs/011-azure-hosting-as-code/architecture/ADR-003-thin-templates-one-parameters-file.md` | `2253e68f5215e25396e6e56645a1c947ccb1c3996263d0caaea0937af7d0d84c` |
| `specs/011-azure-hosting-as-code/architecture/ADR-004-schema-subset-validator.md` | `41ad0818a7c69d6ca0f817c1208468ccaf00c2884c913e338b0b8b969f530be3` |
| `specs/011-azure-hosting-as-code/architecture/ADR-005-bicep-cli-development-tool.md` | `8a4233eacd3c7e9c8b63e9dcc680e10d80035cc32bbd786fef0167b806e1941c` |
| `specs/011-azure-hosting-as-code/architecture/ADR-006-mock-hub-private-endpoints.md` | `7fe46fcad12b5fbd34e83d5ad22ba9c1bf16319221c6a567c3f7c93073b116a9` |
| `specs/011-azure-hosting-as-code/threat-model.md` | `c9c4fdddeffab86f4dbe6dc0be2657535f51902e106378825f9a695294e3e634` |
| `specs/011-azure-hosting-as-code/nfr-verification-plan.md` | `be1f3d2c394fac6f47947a2c60d4f6ff19a503d665a53e398a76c91df8b69bf1` |
| `specs/011-azure-hosting-as-code/test-strategy.md` | `39d73923039b8256cfef7c0811938d3a15548b55e1f71afab5fb0844a4583b01` |
| `specs/011-azure-hosting-as-code/cost-model.md` | `4010939e4bd8f92ca4b01b841c8aa2895ac8d676cc250e0629c588494ae41245` |
| `specs/011-azure-hosting-as-code/ring-fencing-residency.md` | `c33247bb21f0abebab5961cdd9f5b3096c6878a4cd0a2297508930f0622d4af7` |
| `docs/architecture/architecture.md` (proposed change, section 8) | `43b50745563eaf873a2a58cfd3a2a20084e50c624c16dbb12ce4d244c9d2e016` |

Not hashed here: `checklists/` (requirements, whole-feature, open-items, spec-changes), `review/` and
`reviews/` (a person's and the reviewer's notes). No privacy assessment (D12) and no connector
specification (D11): the spec's governance flags are No for both, and no connector is used.

## 2. Summary in five lines

1. One set of Bicep templates in `infra/` hosts the web app, BFF and background service. For the UST profile it also hosts the mock hub. Every environment value comes from a JSON environment profile.
2. `npm run check:profile` validates a profile offline. It returns *accepted*, *not ready to deploy* or *refused*, each reason with a code and a field, and it never prints a secret or identifier. It now also refuses hub hours that do not cover the served environments, duplicate environment names and repeated served environments.
3. `npm run hosting:describe` turns an accepted profile into a template and a parameters file. A person previews and deploys them. An environment is described in two passes (the entry point only after the certificate is imported); `--recovery` describes the recovery-region redeploy. No agent signs in or applies anything.
4. Proposed ADRs: Container Apps (N19); one regional Application Gateway as the entry point (Front Door refused because it is global); thin templates; an in-repo schema validator, so no new package; the Bicep CLI as a pinned tool; mock hub reached only through hub-approved private endpoints.
5. The proposed UST profile has SIM-DEV, SIM-INT, SIM-DEMO and MOCK-HUB, all *service-restricted*, in `australiaeast` with recovery in `australiasoutheast`, 90-day log retention, and 12 placeholders. It needs 9 private DNS zones and 6 private endpoints (plan "Private DNS zones and private endpoints, by kind").

## 3. Trace coverage

- FR-001 to FR-027 and SC-001 to SC-008 are each mapped in plan "Requirement-to-design map". Each has a test, TS-01 to TS-47, except FR-024, the cost model, which the cost owner reviews at G3 on quantities.
- Every NFR the spec cites is in `nfr-verification-plan.md`.
- The constitution check lists P1 to P20 and Part B, each mapped to its gate control. The result is pass with no waiver. P7, P8 and P13 are not applicable, with reasons.
- Not covered here, but carried and named: AZ-12, the pipeline part of AZ-13, NFR-ARC-05, drift detection and failed-deployment handling go to the deployment feature (D-03). Tenant set-up goes to P-06. The CSP content goes to F-010. Sending security events to CON-13 goes to F-008 (the hosting gives the workspace only, D-23). The rest of NFR-AVL-12 is P-05.

## 4. Review results

An independent review, pass 1 (`reviews/plan-review.md`), found 2 blocking items (CHK027, CHK028) and 8 "worth fixing" items. All are applied:

| Review item | Where it is fixed |
|---|---|
| Blocking: standing deploying-identity grant | Decision PD-08 (D-12): service principal, never a person; why the conditioned role-assignment role is needed and its condition (plan "Identity and access"); FR-018 reworded; threat T-16; TS-34, TS-47 |
| Blocking: tags on types that cannot carry them | Decision PD-09 (D-13): FR-014, SC-005, Story 3 scenario 6 reworded; exempt types listed in plan "Tag check"; TS-36 tests the list; note to the standard's owner (FUP-01) |
| 1 Spec changes since G2 | `checklists/spec-changes.md` renumbered in order, with the old 4 to 6 explained |
| 2 FR-026, D-10, Story 3 scenario 12 vs the references file | Reworded: identity names from the profile, principal identifiers from `componentPrincipals` |
| 3 Internal ingress and DNS | Settled in research R-14: a default-domain private DNS zone per environment in both postures |
| 4 Cost | PD-01: G3 decided on quantities; prices before the deployment feature's plan gate; nothing deployed before |
| 5 Counts by kind | Plan "Private DNS zones and private endpoints, by kind"; cost model C-08, C-09 and option B corrected |
| 6 CHK001, CHK003, CHK010 as named decisions | PD-10, PD-11, PD-12 below |
| 7 PD-03 touches FR-013 | Recorded in FR-006 and FR-013 (D-14) |
| 8 Gitleaks | PD-07 decided: `gitleaks` with `.gitleaks.toml`, version pinned at install and recorded at G5; G4 tasks may run it |

The review ran before this round of edits, so a second independent pass has not seen these changes.

## 5. Decisions and follow-ups

Decided on 2026-12-01 by the product owner, who also holds the tech lead, architect, security lead, compliance owner and cost owner roles under WVR-001 (`review/plan-feedback-1.md`). Full table: plan "Decisions and waivers".

| ID | Decision | Owner |
|---|---|---|
| PD-01 | No price invented; G3 on quantities; prices before the deployment feature's plan gate | Cost owner |
| PD-02, PD-03 | Private DNS zones with location `global` accepted; Azure Monitor public endpoint with Entra ID sign-in accepted in both postures (FR-006, FR-013) | Compliance owner, security lead |
| PD-04 | *service-restricted* for the UST environments and hub | Product owner |
| PD-05 | 90 days in the UST profile; no default in a client profile (FR-016) | Security lead |
| PD-06, PD-07 | Bicep pin `0.37.4`; gitleaks with `.gitleaks.toml`, version pinned at install and recorded at G5 | Tech lead |
| PD-08 (CHK027) | Deploying identity is a service principal; no group or person has standing write access | Security lead |
| PD-09 (CHK028) | Tags on every resource that can carry one; exempt types listed; TS-36 tests the list | Architect, cost owner |
| PD-10 (CHK001) | Entry point certificate: two passes; flow in the plan; renewal owner is the UST platform owner | Architect |
| PD-11 (CHK003) | `securityReaders` group per environment and hub, read on the log store only | Security lead |
| PD-12 (CHK010) | Recovery assumes the primary is gone; a person re-supplies secrets and the certificate; recovery resource group, key vault and registry named in the profile | Architect |
| CHK-A | CHK004, 006, 007, 008, 013, 014, 016, 020, 021, 024, 030, 034, 038, 039, 041, 044, 046, 047, 048 applied as the feedback directs (spec D-12 to D-24) | Product owner |

ADR-001 to ADR-006 stay *Proposed* until this gate's approval record accepts them.

**Follow-ups that remain a person's action** (`checklists/open-items.md`; none is marked satisfied):

| ID | Follow-up | Owner | When |
|---|---|---|---|
| FUP-01 | Note to the standard's owner: AZ-15 and FO-12 say "every" resource | Product owner | Before the deployment feature's plan gate |
| FUP-02 | Unit prices for C-01, C-02, C-04 to C-09 | Cost owner | Before the deployment feature's plan gate; nothing deployed before |
| FUP-03 | Spec status lines ("Status: Draft", "G2: not approved") | Approval tooling or a person | At this approval |
| FUP-04 | Replanning list: the deployment feature, the mock package items (image definition, health endpoint, vault read), the tenant-side access set-up, the BFF feature; each gets a feature ID | Product owner | Next replanning |
| FUP-05 | REG-005 for a client deployment, confirmed with the client | Compliance owner | Before release (G7) |
| FUP-06 | F-008 told the hosting gives only the workspace | F-008's author | F-008 specify |

Other open questions, unchanged: CQ-02 to CQ-07 (stopping gateways out of hours; log GB; build effort;
free grant; class of hub lines; FO-14 threshold); P-01 to P-03, P-05 to P-07, A-02, A-03 as in the spec.

**Register change for a person (FO-03):** add quantities to `licence-consumption-register.yaml`:

- LIC-007: 3 environments, each with 1 Application Gateway v2, 1 public IP, 3 container apps, 1 key vault, 1 Basic registry, 1 workspace, 2 private endpoints and 3 private DNS zones (*service-restricted*).
- LIC-008: 1 mock hub, with 1 container app, 1 key vault, 1 Basic registry and 1 workspace; no private endpoint and no private DNS zone while *service-restricted*.

**Needed from other features (not blocking):**

- From F-002 (mock package items, on the replanning list): a container image definition, a `/health` endpoint, and reading the mock key by managed identity.
- From F-010, F-012 and the BFF feature: image, `/health`, the CSP, and serving under `/` and `/api`.
- From the deployment feature: image builds, drift detection and failed-deployment handling.

## 6. Changes since last approval

- `spec.md` changed after G2 and is re-approved at this gate. Changes: `checklists/spec-changes.md` (19 numbered changes; decisions D-12 to D-24 and D-10 reworded). Current hash `9847645c67e2`.
- Because of the spec change, the G2 approval record is stale. That is expected at the plan gate; a person re-approves it with G3.
- New profile fields: `accessGroups.securityReaders`, `recoveryResourceNames`; new references field `importedCertificates`; three new reason codes (`environment-name-duplicate`, `served-environment-duplicate`, `hub-hours-not-covering`); new option `--recovery`; new tests TS-44 to TS-47; new threats T-16 to T-18 and P-04; new research R-14. The profile schema stays at `1.0.0` because no profile has been placed.

## 7. Agent self-check

- **Checks run in this session (Observed):**
  - `jq empty` on the three contract files: parsed.
  - `shasum -a 256` on every file in section 1: the hashes above.
  - Search of the plan files for the old spec hash: none left outside the G2 pack and the spec review (history).
- **Checks not run:** `check_gate.py` (not run in this round; applying feedback is not a gated stage), `check_residency.py`, build, lint, type-check, test (no code at plan stage), a second independent review.
- **Rules followed:**
  - No human-owned file was edited. `docs/architecture/architecture.md` is this plan's proposed deliverable.
  - Nothing under `environments/` was written; no sign-in or network call; no price invented; no fixture or file holds a region outside Australia.
  - The spec's gate status lines were not edited.
- **Agent context file:** no update step applied.
- **Stop events:** none.
- **Injection suspects:** none.

## 8. Recommendation (the agent's, not a decision)

Approve G3 with these conditions:

- S-01 to S-10 are run by a person before G6. S-09 now also covers the default-domain private DNS zone and the gateway's backend health (research R-14). S-09 failing sends the plan back to G3.
- Nothing is deployed until the cost owner has supplied unit prices (FUP-02).
- At deploy time, a person confirms that each deploying identity is a service principal and that no named group is a UST support group (quickstart step 2).

Waiting for human decision on G3.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/011-azure-hosting-as-code/review/plan-feedback-1.md` | G3 feedback 1, 2026-12-01 | Not hashed (a person's note) |
| `specs/011-azure-hosting-as-code/reviews/plan-review.md` | Independent review, pass 1 | Not hashed (review record) |
| `specs/011-azure-hosting-as-code/spec.md` | After G3 feedback 1 | `9847645c67e2` |
| `specs/011-azure-hosting-as-code/plan.md` | After G3 feedback 1 | `8aff682d212a` |
