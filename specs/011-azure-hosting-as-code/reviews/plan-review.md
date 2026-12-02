# Independent review: plan gate

Pass: 2

Blocking findings: 0

Reviewed against E02 and E03 and the "Plan and checklist" items of `prompts/author-self-check.md`. Earlier gates: I relied on the G2 record for the baseline and did not run the G2 gate check; G3 is the gate under review. **Observed** this session: every file hash in the G3 pack section 1 (spec, plan, research, data model, quickstart, four contracts, six ADRs, feature architecture, threat model, NFR plan, test strategy, cost model, ring-fencing, `docs/architecture/architecture.md`) matches the file on disk, and `spec.md` is `9847645c67e2`, the hash the plan cites. **Inferred**: the rest, by reading `plan.md`, `spec-changes.md`, `test-strategy.md`, `threat-model.md`, `cost-model.md` and the G3 pack. I did not run `check_residency.py`.

## Spec changes since G2 (for the re-approval)
`checklists/spec-changes.md` lists 19 numbered changes, renumbered with no gaps; the earlier gap (old numbers 4 to 6) is explained. They cover: Story 1 renumbering and new scenarios 17 and 18; FR-002, FR-004, FR-005, FR-006, FR-007, FR-009, FR-013 to FR-018, FR-021, FR-023, FR-025, FR-026; decisions D-12 to D-24 and D-10 reworded; A-01, P-04, P-05, P-07. Decisions D-12, D-13, D-14, D-15, D-16, D-17, D-19, D-20, D-22 and D-23 change what is built (identity kind, tag exemptions, retention, `securityReaders`, hub hours, recovery names), but each is a product-owner decision recorded in `review/plan-feedback-1.md`, not a new scope item. The only part not applied (header status lines, CHK037) is left to the approval tooling.

## Earlier findings (pass 1)
| # | Finding | Status |
|---|---|---|
| B1 | Deploying identity: undefined kind, standing high-privilege grant | **Fixed.** PD-08 / D-12 in the plan table; "Identity and access" explains why the role-assignment role is needed and limits it by condition to four roles on one resource group; FR-018 now says "no group or person"; T-16; TS-34 (scope and condition) and TS-47 (`ServicePrincipal`) |
| B2 | "Every resource" tags vs types that cannot carry tags | **Fixed.** PD-09 / D-13; exempt list in plan "Tag check"; FR-014, SC-005, Story 3 scenario 6 reworded; TS-36 tests the list in both directions; FUP-01 is the note to the standard's owner |
| W1 | Spec changes since G2 | **Fixed.** Listed above |
| W2 | FR-026 / D-10 / scenario 12 "from the profile" | **Fixed.** D-10 and change 8 split names (profile) from principal identifiers (`componentPrincipals`) |
| W3 | Entry point reaching internal backends (DNS) | **Fixed.** Default-domain private DNS zone per environment, research R-14, "Private DNS zones and private endpoints, by kind", Simplicity check row |
| W4 | Unit prices missing | **Not a defect.** PD-01 decides G3 on quantities; prices block deployment, not this gate |
| W5 | Counts for a client profile | **Fixed.** The by-kind table gives client environment 3 zones and 2 endpoints |
| W6 | CHK001, CHK003, CHK010 not named decisions | **Fixed.** PD-10, PD-11, PD-12 in the plan and pack; certificate two-pass flow with failure path and renewal owner |
| W7 | PD-03 touches FR-013 | **Fixed.** Recorded in FR-006 and FR-013 (change 10) |
| W8 | Gitleaks command | **Fixed.** PD-07 gives the command; the version is pinned at install and recorded at G5 |

## Blocking
None.

## Worth fixing
- `plan.md` "Identity and access", G-06 and G-09: the deploying identity holds a **standing** Contributor on its resource group. PD-08 accepts this and the argument (service principal, no person signs in, scope limited) is coherent; the approver should still notice it is the largest standing grant in the design. No change needed unless the approver wants the grant eligible rather than standing.
- `plan.md` Tag check: "whether ARM accepts a tag on a listed exempt type" is **Inferred** and confirmed only by sandbox S-01. A type wrongly listed as exempt would hide an untagged resource; TS-36 cannot catch that. Acceptable, as S-01 is named.
- `plan.md` "Entry point certificate flow": renewal is a manual operating task for the platform owner with no reminder or alert described. Consider asking the deployment feature to add certificate-expiry alerting at the next replanning.

## Assumed defaults for the approver
| Default | Where | Note |
|---|---|---|
| `service-restricted` posture for UST environments (PD-04), 90-day retention (PD-05), Bicep CLI `0.37.4` (PD-06), gitleaks (PD-07) | Plan decisions table | Decided by the product owner on 2026-12-01 in plan feedback 1, not merely assumed; none contradicts an approved source |
| Up to 8 environments per profile; check under 5 s for 256 KiB (PF-01) | Plan Technical Context | Proposals; nothing in the baseline conflicts |

## Checked and found sound
- Every FR-001 to FR-027 and SC-001 to SC-008 maps to a design element and a test (TS-01 to TS-47) or sandbox check; FR-024 is a cost-model review item. New tests TS-44 to TS-47 match the new rules.
- Constitution Check lists P1 to P20 and Part B with `GTE-…` controls; not-applicable rows give a reason. `docs/architecture/architecture.md` is updated, with flows and failure paths.
- New technology: Container Apps (ADR-001), Application Gateway (ADR-002, not on the radar), Bicep (radar), no npm package (ADR-004). Direct calls: none. No connector added; the mock hub is `ust-internal` only and refused in a client profile.
- Counts agree across plan and cost model: 9 zones and 6 private endpoints for the proposed UST profile; option B 14 and 14 (5 and 8 more); 18 new resource types; 12 placeholders.
- Route list RT-01 to RT-13 is tested by TS-30; client security-event destination route is recorded against N16 rather than silently omitted.
- Threat model covers T-01 to T-18 with controls and tests; least privilege is explicit for each identity (G-01 to G-10); no browser secret or Graph scope; no agent applies, signs in or writes `environments/`.
- Processing location is recorded for every component; `global` private DNS and the public Azure Monitor endpoint are decided, not hidden.
- Cost, owner, class and rollback (including soft-deleted vaults) are stated; zeros are explained.
- `git status` shows only `docs/architecture/architecture.md` modified among existing files, which is the plan's deliverable; no human-owned file was changed by the run.

## Sources used
| Path | Version | Hash |
|---|---|---|
| `specs/011-azure-hosting-as-code/plan.md` | as in the working tree | `8aff682d212a` |
| `specs/011-azure-hosting-as-code/spec.md` | after G3 feedback 1 | `9847645c67e2` |
| `governance/packs/011-azure-hosting-as-code/G3-pack.md` | second submission | not computed |
| `governance/prompts/reviews/E02-architecture-plan-review.prompt.md`, `E03-security-threat-review.prompt.md` | 2.7.0 | not computed |
