Ready for review

# G2 pack — F-004 Sign-in with Entra ID — prepared by agent for human review (revision 3, after G2 feedback #2)

Addressed to the product owner and tech lead (the same person, under waiver WVR-001).

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/004-sign-in-with-entra/spec.md` | `a2b74744958d055d5ebdb22b9c07e1f98da09e83935f8b391e07aebfdbb31948` |
| `specs/004-sign-in-with-entra/checklists/requirements.md` | `5c7e24dde2a4332b4cd37544db66bfb3b73f4f00456b61c5c8f1ef01a904fb5c` |
| `specs/004-sign-in-with-entra/clarifications-pending.md` | `5f8669d0dcd73b7b6e9f4ca30451505faba28a8c5cf58f21cfe46878f549191e` |
| `specs/004-sign-in-with-entra/review/impact.md` | `0f2a605242f2fcf4476fed1bee9fe35680360c03e2c234341401f0385a3f1af9` |
| `.specify/feature.json` | `57ab7346c9d4bc12d6fffac37e60dfcbafb7264771fd3ee288aaea635c7cbdbd` |

## 2. Summary in five lines

- F-004 specifies sign-in with the organisation account (Entra ID). The backend accepts a token only if it is valid, comes from the one tenant named in the environment profile, and names an account that holds a hub group.
- Two tenants (SIM-TEN-02): the identity mock holds the 25 Gov-Sim accounts in a separate simulated tenant, so their tokens are refused as "not signed in" (wrong issuer) in simulated and sandbox mode alike (FR-005, SC-002).
- Each account kind has one expected outcome in every mode (FR-035): active hub-group account signed in; account with no hub group (at least one, in the answer key) not allowed; the major projects lead, disabled at T, not signed in; Gov-Sim not signed in.
- The seed holds content type 24 as it stands at T; F-009 adds the change records (FR-036). Directory records are regenerated, never edited by hand (FR-033).
- CON-01 reads the directory read-only as the service. O-01 now covers `User.Read`, the backend scope and the directory permission, for the security lead by G3.

## 3. Trace coverage

**Observed**: a grep of `spec.md` for NFR, SIM, IT, SYN, FS-ACC and BI ids lists 118 distinct ids, and each has a row in the coverage table. Section-level rows cover SIM 5.16, SIM 6.2, SYN 5.3, SYN 6.3 event C7, SYN 8 content type 24, SYN 9.2 and SYN 13.2. The standards, register and decision ids (SC, CF, DC, MS, REG, WVR, manifest decisions) are in a second table.

| Status | IDs |
|---|---|
| Covered | NFR-SEC-A01, A06, A07, A09, A11, D01, D07; NFR-ARC-10, 11, 13; NFR-INT-03, 05, 06, 08 to 11, 13; NFR-UX-01, 09; SIM-CON (except 09), SIM-MCK (except 02), SIM-M365, SIM-DAT-01 to 04, 09, 10, 11, SIM-TEN-01, 02, SIM-DIR-03, 05, SIM-PRN-01, 12; IT-41, 42, 47 to 49, 101, 102, 124; SYN-SEED-01 to 05, SYN-KEY-04, 06, SYN-TIM-01, SYN-PRN-07, SYN-CHK-15, 16, 19, SYN-SAF-01, 09, 10, SYN-GEN-06; SYN 13.2 step 2; BI-09 |
| Covered in part | NFR-SEC-A02 (tenant policy; IT-01 by a person), A12 (role and scope refusal is F-006), A13 and NFR-LIC-02 (cost model at plan), NFR-SEC-L01 (sign-in and refusals only); SIM 5.16 and SYN 8 content type 24 (change records are F-009); SYN 6.3 event C7 (account state at T only); SIM-DIR-01 (plan lists the call); IT-115 (sandbox side by a person); SYN-SAF-02 (decision 5; F-048 and F-036); FS-ACC-01 (no hub group means refused; role-level access is F-006) |
| Applied for this build | SYN D14 (45 accounts); SIM open question Q4 (two tenants) |
| Out of scope | NFR-SEC-A03, A10, FS-ACC-03, 04 (F-006); A04, FS-ACC-09, IT-02 to 04 (F-009); A05, FS-ACC-10 (F-008); A08 (client process, Q6; noted at F-036); NFR-INT-12, SIM-CON-09, IT-01 (F-036); SIM-MCK-02 (F-011); SYN-SEED-06 (F-019); IT-126 (F-017); SYN-GEN-01 to 05, 07 (AI writer not used) |

**Open trace inputs**: none.

## 4. Review results

- **Observed**: every point of G2 feedback #2 is applied. Where each one landed is listed in `clarifications-pending.md`, section "G2 feedback #2":
  1. Two-tenant model, SIM-TEN-02 cited: FR-005, Story 2 scenario 11, SC-002. Gov-Sim is removed from FR-034, SC-008, Story 2 scenario 6, the edge case and the Actors table. The single-tenant fallback is a MUST NOT.
  2. One outcome per account kind in every mode: new FR-035 (table), Story 2 scenario 10, SC-009.
  3. At least one seeded Evoenergy account with no hub group, recorded in the answer key: FR-034, SC-008, SC-004.
  4. Leaver disabled at T and refused, new starter active: new FR-036, Story 2 scenarios 8 and 9, SC-001, SC-004. FR-036 states which parts of content type 24 this seed holds and which F-009 adds.
  5. O-01 extended to `User.Read` and the backend scope, owner security lead, due G3: O-01, FR-012.
  6. Regeneration only, no hand editing of directory records: FR-033, Story 5 scenario 10.
  7. FR-007 and FR-032 reworded as MUST NOT.
- **Observed**: the requirements checklist has all 24 items ticked, and `spec.md` has 0 `[NEEDS CLARIFICATION]` markers (grep).
- **Observed**: the hashes in section 1 were computed after the last edit to each file. Source hashes cited in `spec.md` match the files (the baseline check passed).
- **Not run**: a second independent E-review and the traceability script.

## 5. Assumptions and open questions

| Item | Owner | Status |
|---|---|---|
| Q1 to Q9, mock tokens, and the seven decisions of feedback #2 | Product owner, security lead | Decided; applied |
| **Reviewer note, FR-036**: the content type 24 split is the author's reading. This seed: users, groups and memberships at T, and each account's state at T. F-009: change records applied while the mock runs, movers between scopes, acting roles and the one person in two scopes (these need groups mapped to scopes, F-006). | Product owner | Confirm at this review |
| **Q10 / O-03**: the pack has no invented name list, and the agent may not write one. Recommended: a person supplies a fixed list of given names and family names. | Product owner | Open; not blocking G2; needed before G4 |
| **P-05**: the six non-persona accounts are the six SYN 5.3 storyline characters, including the major projects lead and the new starter. | Product owner | Confirm at this review or by G3 |
| **O-01**: approve `User.Read`, the backend scope `api://<bff-app-id>/access_as_user` (both `proposed` in the register) and add the directory entry, approved for the UST environment, before code uses any of them. | Security lead | G3 |
| O-02: catalogue residency for SYS-001 is still a placeholder. Decision 6 places the pilot in Australia. | Architect | Before G3 |
| A-02 (the rest of "valid"), P-02 (seed viewers), P-04 (glossary terms), P-06 (log identifier) | Security lead, glossary owners | By G3 |
| Regulatory applicability for REG-001, REG-002, REG-003 and REG-005 is not decided by this pack. | Compliance owner | Open |
| Assessments triggered: template D14 ring-fencing and residency; template D11 connector specification; a short E09 check; template D13 cost model; NFR-INT-06 listing of the one direct call. | Plan stage | Before G3 |

## 6. Changes since last approval

No G2 approval exists yet. Changes since revision 2 of this pack:
- `spec.md`: new FR-035 (account kinds and outcomes by mode) and FR-036 (leaver, new starter, content type 24 split); FR-005, FR-007, FR-012, FR-024, FR-031 to FR-034 changed; Story 2 scenarios 8 to 11 added, scenario 6 changed; Story 5 scenarios 5 and 10 changed; SC-001, SC-002, SC-004, SC-008 changed, SC-009 added; two key entities and seven coverage rows added; O-01 extended; a clarifications session for feedback #2.
- `clarifications-pending.md`: section "G2 feedback #2" with the seven decisions, where each is applied, and two reviewer notes; Q5, Q7 and Q8 rows updated.
- `checklists/requirements.md`: regenerated; all 24 items ticked.
- `review/impact.md`: section for feedback #2; still nothing downstream to invalidate.

## 7. Agent self-check

- **Observed**: `python3 governance/scripts/check_gate.py --baseline` passed in this session.
- **Observed**: `python3 governance/scripts/check_gate.py --gate G0 --gate G1 --feature 004-sign-in-with-entra` passed (WVR-001 in force until 2027-03-31).
- **Not run**: build, test, lint, type check, security scan, and the residency and Graph-scope scans. This stage changes no code, connector or Graph permission.
- **Observed**: no human-owned file was edited. Only files under `specs/004-sign-in-with-entra/` and this pack changed.
- **Observed**: `INJECTION-SUSPECT`: none.

## 8. Alignment review

- **Built so far**: F-001 skeleton; F-002 connector and mock frameworks; F-003 generator and a starter pack.
- **This feature adds**: sign-in, token acceptance limited to hub users of one tenant, CON-01, and the identity mock with two simulated tenants and its seed.
- **Drift and tensions**:
  - The two-tenant model makes the ring-fence between the client and government a tenant boundary, as it is in real life, rather than a group rule. That is closer to intent.
  - F-002's mock credentials use two fixed personas and one issuer. The identity mock now needs two issuers and a token per seeded user. The plan must extend F-002's model, not add a second one.
  - `features.yml` lists F-004 as depending on F-002 only, but the seed needs the F-003 pack and a name list (Q10). Fix at the next replanning.
- **Differentiator idea**: the "sign in as" switcher in simulated mode can now show one account of each kind in FR-035, with its expected outcome beside it, so a reviewer sees all four outcomes in under a minute.

## 9. Recommendation

**Agent recommendation, not a decision**: approve G2 if FR-035, FR-036 and the content type 24 split read as you intended. Confirm P-05 now or at G3, and answer Q10 before G4. No approval is inferred.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/F15-gate-pack-template.md` | F15 2.0.0 | `81efab523a1d` |
| `specs/004-sign-in-with-entra/review/spec-feedback-1.md` | G2 feedback #1 | `3aeb0027b0f2` |
| `specs/004-sign-in-with-entra/review/spec-feedback-2.md` | G2 feedback #2 | `6b74ecaef5c7` |
| `specs/004-sign-in-with-entra/reviews/spec-review.md` | Independent spec review | `ea344fbaa03d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned (decisions 1 to 6) | `11ac1faacfb9` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `54fc883f1800` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `dced54234737` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 1 Dec 2026 | `8becd454d0de` |
| `features.yml` | Backlog draft | `9dd2af7a712e` |
| `prompts/apply-feedback.md` | Apply feedback | `47bed2215f50` |
| `prompts/author-self-check.md` | Specify list | `e3053ea6faa6` |
| `specs/004-sign-in-with-entra/spec.md` | Revision 3 | `a2b74744958d` |
| `specs/004-sign-in-with-entra/checklists/requirements.md` | Revision 3 | `5c7e24dde2a4` |
| `specs/004-sign-in-with-entra/clarifications-pending.md` | Revision 3 | `5f8669d0dcd7` |
| `specs/004-sign-in-with-entra/review/impact.md` | Revision 2 | `0f2a605242f2` |

Waiting for human decision on G2.
