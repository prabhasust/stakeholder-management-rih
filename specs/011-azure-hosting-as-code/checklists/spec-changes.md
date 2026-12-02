# Spec changes: Azure Hosting as Code (F-011)

**Status**: Applied to `spec.md`. Every edit below was made after the G2 approval, so the G2 approval is stale for them; a person re-approves the spec at the plan gate. The current spec hash is `9847645c67e2` (first 12 characters of SHA-256), cited in the plan, research, data model, test strategy, threat model, cost model and architecture files.
**Source**: G2 approval notes (`governance/approvals/011-azure-hosting-as-code/G2.yaml`); checklist `whole-feature.md`; G3 feedback 1 (`review/plan-feedback-1.md`).

The earlier log numbered its changes 1, 2, 3, 7 and 8. Numbers 4 to 6 were the three wording items that were *not* applied then (the header status, FR-014 and FR-005); none was dropped without a reason, and each is applied below (changes 9, 11 and 16 to 18). The list is renumbered in order and has no gaps.

## Applied at the checklist step (before G3 feedback 1)

| # | Where | Change | Checklist |
|---|---|---|---|
| 1 | Story 1 scenarios | Renumbered in order: the client security-event destination scenario is now 15, placeholders plus a broken rule is now 16. Updated the Scope coverage row for NFR-SEC-D07 ("14 and 15"), `test-strategy.md` TS-15 and TS-16, and plan "G2 approval notes". The overlap of 6 and 11 is kept on purpose: 11 adds that the Production refusal depends on the type, not the name. | CHK036 |
| 2 | FR-026 | First clause states the mock-key exception: the mock hub's deploying identity grants the custom components of each simulation environment read access to the mock key (FR-011). | CHK036 |
| 3 | FR-021, Story 4 scenario 4 | "in the UST subscription" became "in the mock hub's own subscription" (FR-003, D-08). | CHK029 |
| 4 | FR-025 | Added each entry point host name to the named-reference fields (data model 1.3 and TS-09 already require it). | CHK031 |
| 5 | Story 1 scenario 2 | The result names the field, and the value unless it is shaped like a secret or an identifier (SC-008; data model section 3, `region-not-australian`). | CHK032 |

## Applied after G3 feedback 1 (2026-12-01)

| # | Where | Change | Decision | Checklist |
|---|---|---|---|---|
| 6 | Decisions tables | New table "Decisions recorded at the plan gate" with D-12 to D-24. D-10 now says the identity names come from the profile and the principal identifiers from the references file | D-10, D-12 to D-24 | all below |
| 7 | FR-018, FR-026, Story 3 scenarios 11 and 12 | A deploying identity is a service principal, never a person; "no group or person" holds standing write access; "support group" defined and confirmed by a person | D-12, D-22 | CHK027, CHK024 |
| 8 | FR-026, Story 3 scenario 12 | Aligned with the references file: names of the components' identities from the profile, principal identifiers from `componentPrincipals` (plan review item 2) | D-10 | review |
| 9 | FR-014, SC-005, Story 3 scenario 6 | "Every resource" became "every resource that can carry a tag"; the plan lists the exempt types; Scope coverage rows AZ-15 and FO-12 note the reading | D-13 | CHK028 |
| 10 | FR-006, FR-013, Story 3 scenario 5 | Private DNS zones with location `global` are accepted; Azure Monitor ingestion over its public endpoint with Entra ID sign-in is accepted in both postures; a route to a client's security-event destination is not described (N16) | D-14, D-24 | CHK033, CHK006 |
| 11 | FR-015, Story 3 scenario 7 | Budget in AUD, 70% forecast and 90% actual; a *Production* environment has no working hours (profile refused otherwise); the hub's working hours must cover its served environments' | D-17, D-19 | CHK014, CHK007, CHK030 |
| 12 | FR-016, Story 3 scenario 9 | Retention (90 days in the UST profile, no default in a client profile); `securityReaders` groups; the CON-13 clause removed (the hosting gives the workspace only; F-008 owns the sending) | D-15, D-16, D-23 | CHK002, CHK003, CHK021, CHK041 |
| 13 | FR-017, FR-003, Story 3 scenario 10 | Recovery assumes the primary's resources are gone; the profile names the recovery resource group, key vault and registry | D-20 | CHK010 |
| 14 | FR-009, Story 1 scenarios 17 and 18 | Duplicate environment names and repeated `servedEnvironments` entries refused; hub hours scenario added | D-17, D-18 | CHK008, CHK007 |
| 15 | FR-004 | `schemaVersion` rule: any change bumps it, the check accepts only the current one | D-21 | CHK016 |
| 16 | FR-005 | Lists every rule the check enforces (FR-006 to FR-010, FR-013, FR-015, FR-016, FR-021, FR-025, FR-027) | D-24 | CHK030 |
| 17 | FR-002, FR-007, FR-023, FR-025 | Schema change is a change to rules, not templates; research R-10 normative for FR-007 and FR-025; preview before every deploy with no drift detection; `securityReaders` named-reference field | D-24 | CHK038, CHK020, CHK004 |
| 18 | Success Criteria | Note that scenarios and tests are the measure for FR-007, FR-011, FR-013, FR-016 to FR-018 and FR-021 | D-24 | CHK039 |
| 19 | Assumptions and proposals, Scope coverage, Data and classification, Governance flags | A-01 reworded; P-04 decided; P-05 note; new P-07 (replanning list); AZ-17, DC-02 and REG rows; profile fields classed `general`; REG-005 does not apply to the UST pilot | D-24 | CHK034, CHK044, CHK046, CHK047, CHK048 |

## Not applied

| Wording | Why | Checklist |
|---|---|---|
| Header "Status: Draft" and "G2: not approved (filled only by the approval record)" | The approval tooling or a person fills gate status lines (A1 rule 8); no action by the agent | CHK037 (open-items FUP-03) |

## Sources used

| Path | Version | Hash |
|---|---|---|
| `specs/011-azure-hosting-as-code/spec.md` | After G3 feedback 1 | `9847645c67e2` |
| `specs/011-azure-hosting-as-code/review/plan-feedback-1.md` | G3 feedback 1 | Not hashed (a person's note) |
