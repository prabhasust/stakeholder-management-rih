# Clarifications pending — F-004 Sign-in with Entra ID

Ready for review. Q1 to Q9 were answered by the product owner, who also holds the security lead role under waiver WVR-001, at the G2 review (`review/spec-feedback-1.md`, 2026-12-01). The answers are applied in `spec.md`, and no `[NEEDS CLARIFICATION]` marker remains. One new question (Q10) came out of applying them. It does not block the spec. G2 feedback #2 (`review/spec-feedback-2.md`) added seven decisions, recorded in the section "G2 feedback #2" below; they change how Q7 and Q8 are applied to the Gov-Sim accounts.

| Question | State | Where applied in `spec.md` | Decided by |
|---|---|---|---|
| Q1 | Decided: option A, 45 accounts | FR-025, FR-024, Story 5 scenario 5, SC-004; mapping of the six accounts is proposal P-05 | Product owner |
| Q2 | Decided: option B, script only; WVR-002 not extended | FR-033, Story 5 scenario 10, governance flag "AI" | Product owner |
| Q3 | Decided: option A (default accepted) | FR-009, Story 1 scenario 5 | Product owner |
| Q4 | Decided: option A (default accepted) | FR-010 | Security lead |
| Q5 | Decided: option A, one read-only directory permission for the UST pilot environment; O-01 extended to `User.Read` and the backend scope (feedback #2) | FR-012, "Proposed entry for the permission register", O-01 | Security lead |
| Q6 | Decided: option B (default accepted) | Scope coverage row NFR-SEC-A08 | Product owner |
| Q7 | Decided: option A, one issuer named in the environment profile; Gov-Sim accounts belong to a separate tenant and are refused as "not signed in" (feedback #2) | FR-005, Story 2 scenarios 2 and 11, edge cases, SC-002 | Security lead |
| Q8 | Decided: option A, refuse an account that is not a hub user; the seed holds at least one such Evoenergy account (feedback #2) | FR-034, Story 2 scenario 6, edge cases, SC-008 | Security lead |
| Q9 | Decided: option A (default accepted) | FR-009, Story 1 scenario 9 | Product owner, security lead |
| Mock tokens | Decided: the backend accepts them in simulated mode only | FR-007, Story 2 scenario 4, SC-002 | Product owner |
| G2 feedback #2 (seven decisions) | Decided | FR-005, FR-007, FR-012, FR-032 to FR-036, Story 2 scenarios 8 to 11, Story 5 scenarios 5 and 10, SC-001, SC-002, SC-004, SC-008, SC-009, O-01 | Product owner, security lead |
| Q10 | **Open, not blocking the spec**: where the invented name list comes from | O-03, FR-033 | Product owner, before G4 |

Addressed to the product owner and tech lead (the user holds both roles under waiver WVR-001).

## Q1 — How many simulated Evoenergy accounts does the identity seed hold? (FR-025)

**Context**: The Synthetic Data Specification v1.3 section 5.3 says "45 accounts, from SIM 6.2", and its volume table (9.2) says "Evoenergy accounts 45". The persona counts in the Integration Simulation Specification v1.5 section 6.2 add up to 39 (20 + 2 + 2 + 2 + 4 + 2 + 1 + 1 + 2 + 3, counting relationship owners as part of the 20 engagers). Both documents record the mismatch as open: SYN decision D14 and SIM open question Q18, both owned by UST. SIM-DAT-11 (Integration Simulation Specification v1.5) settles which document to follow: "The Synthetic Data Specification says what the data contains ... Where it and this section differ on the data, it is the one to follow." That rule points to 45.

| Option | Answer | Implications |
|---|---|---|
| A | 45 | Follows SIM-DAT-11, SYN 5.3 and SYN 9.2. Six accounts are not tied to a SIM 6.2 persona; the spec must say what they are. |
| B | 39 | Matches the SIM 6.2 personas exactly, but goes against SIM-DAT-11. The SYN 5.3 cast (45) and any count derived from it would be corrected. |
| C | 45 now, with the six extra accounts named as a new persona line in SIM 6.2 | Keeps both sources consistent but changes an approved baseline document. |

**Recommended default**: A (45), because SIM-DAT-11 makes the Synthetic Data Specification the one to follow. (The first draft recommended B without citing SIM-DAT-11; the reviewer was right to raise it.)

**Decision (product owner, G2 feedback #1)**: Option A, 45 accounts, because SIM-DAT-11 says the Synthetic Data Specification governs where the two differ. Name the six accounts not tied to a persona.

**Applied**: FR-025 names the six as the SYN 5.3 storyline characters whose role is not a SIM 6.2 persona: regulatory manager, gas transition lead, connections manager, network planning engineer, major projects lead and new starter. This mapping is inferred from SYN 5.3, so it is recorded as proposal P-05 for the product owner to confirm. The alternative reading is that those characters sit inside the 20 engagers, and the six extra are unnamed "Others".

## Q2 — May the coding agent write the new directory content under WVR-002? (FR-033)

**Context**: Baseline manifest decision 4 lets the build's coding agent write invented synthetic content "under waiver WVR-002". WVR-002 itself is narrower: it allows "the invented synthetic content of the synthetic data pack (feature F-003), once, at build time" and says "nothing else is covered". So WVR-002 governs, and it covers F-003 only. F-004 adds directory records (users, groups, memberships) to the pack.

| Option | Answer | Implications |
|---|---|---|
| A | Extend WVR-002 to F-004's directory content | Same controls apply (audit trail, named-person review). The waiver is a human-owned file; a person changes it. Expires 31 Mar 2027 as before. |
| B | Generate directory records by script only, from the fixed made-up name list and the existing cast, with no new agent-written prose | No waiver change. Directory records are structured fields (names, titles, groups), so this may be enough. A person confirms the name list is screened. |
| C | A person writes or approves the content outside the agent | Slowest; no waiver question. |

**Recommended default**: B.

**Decision (product owner, G2 feedback #1)**: Option B. Generate directory records by script from the invented name list and the existing cast, with no agent-written prose. The waiver is not extended.

**Applied**: FR-033, Story 5 scenario 10. The governance flag "Adds an AI behaviour" stays Yes only because the seed reuses the F-003 cast, which the agent wrote under WVR-002; the assessment is a short E09 check that nothing new is agent-written. Applying this decision raised Q10.

## Q3 — What session time-out applies in simulated mode? (FR-009)

**Context**: NFR-SEC-A09 says sessions "time out per Evoenergy policy". No value is in the baseline. F-002's mock credential lasts one hour (`mocks/shared/persona.ts`, Observed).

| Option | Answer | Implications |
|---|---|---|
| A | A setting with a placeholder value in the UST profile, to be replaced by the client's policy | Matches NFR-ARC-10 (client values are settings) and baseline manifest decision 6 (the environment is a profile). |
| B | One hour, matching the mock credential | A number the baseline does not give; it would be an invented requirement. |

**Recommended default**: A.

**Decision (product owner, G2 feedback #1)**: Default accepted (option A). The plan names the setting and its placeholder; no value is claimed as the client's.

## Q4 — Should the backend also refuse a token with no proof of multi-factor sign-in? (FR-010)

**Context**: NFR-SEC-A02 puts MFA in Conditional Access in the tenant. IT-01 tests it in the sandbox. The identity mock "issues test tokens" and cannot prove MFA (SIM section 13).

| Option | Answer | Implications |
|---|---|---|
| A | No extra check; Conditional Access is the control | Simple; matches the baseline's evidence ("Conditional Access policy export"). |
| B | Backend refuses a token with no multi-factor claim; the mock can issue one test token without it | Early warning in simulation; adds a rule the baseline does not ask for, and a mock behaviour that is not proof. |

**Recommended default**: A.

**Decision (product owner as security lead, G2 feedback #1)**: Default accepted (option A). Former proposal P-03 is closed.

## Q5 — Graph permission for the CON-01 directory read (FR-012, O-01)

**Context**: `governance/standards/graph-permission-register.yaml` lists `User.Read` (delegated, web sign-in) and the backend scope, all `proposed`. It has no entry for the read of users and groups that CON-01 does as the service. A scope may be used in code only after its entry is approved (MS-06). Application permissions need "ADR + security lead + client approval" (register rule). The register is human-owned; this feature does not edit it.

| Option | Answer | Implications |
|---|---|---|
| A | Security lead adds and approves a read-only directory permission before G3 | The plan can name it. Application-type permissions need an ADR, the security lead and the client (register rule). |
| B | CON-01 reads only what a delegated permission allows | Weakens FR-006: CON-01 acts as the service because no user is present. |

**Recommended default**: A.

**Decision (product owner as security lead, G2 feedback #1)**: Option A. One read-only directory permission is approved for the UST environment of the pilot. List it as a proposed entry for the permission register. Client approval is required before a client deployment.

**Applied**: FR-012 and the spec section "Proposed entry for the permission register". The candidate scope is `Directory.Read.All` (application, read-only). The plan's ADR confirms it is the least single permission that reads users, groups and memberships, or names a narrower one. The security lead adds the entry to the register before any code uses it (O-01).

**Reviewer note**: The register's rule says application permissions need client approval, with no exception for an environment. The decision limits client approval to client deployments. The spec records the decision as given. The security lead may want the register entry to say "client approval: required before any client deployment" so `check_gate.py` and the rule read the same way.

## Q6 — Which feature carries NFR-SEC-A08 (access recertification every six months)? (Scope coverage)

**Context**: NFR-SEC-A08 is an MVP requirement. No feature in `features.yml` names it. F-034 Administration (FS 6.19) is the closest fit.

| Option | Answer | Implications |
|---|---|---|
| A | Assign it to F-034 at the next replanning | A person edits the backlog. |
| B | Treat it as a client process outside the build | Needs a recorded reason; the NFR says Evoenergy certifies it. |

**Recommended default**: B, with a note at pilot readiness (F-036), because the NFR names the client as the actor.

**Decision (product owner, G2 feedback #1)**: Default accepted (option B).

## Q7 — Which token issuers does the hub trust? (FR-005, A-02)

**Context**: FR-005 refused a token "issued by an issuer the hub does not trust", but nothing said who is trusted. The Functional Specification lists the UST support administrator as UST managed-service staff (FS 2.1, FS-ACC-10). NFR-SEC-A01 says only "organisation account". Baseline manifest decision 6 makes the target environment a profile.

| Option | Answer | Implications |
|---|---|---|
| A | Only the client's own tenant | Smallest door. UST support staff would need an account in the client's tenant; matches "organisation account". |
| B | The client's tenant, plus guest accounts invited into the client's tenant | Guests still arrive on a token from the client's tenant, so one issuer; adds a guest-account case to the seed and the tests. |
| C | The client's tenant plus UST's tenant | Two issuers, a second trust relationship; needs the security lead and the client to approve. |

**Recommended default**: A (one issuer, set by the environment profile).

**Decision (product owner as security lead, G2 feedback #1)**: Option A. One issuer: the tenant named in the environment profile (baseline manifest decision 6).

**Applied**: FR-005, Story 2 scenario 2, the edge case "another tenant", A-02. In simulated mode the identity mock's simulated Evo-Sim tenant is the one named. Since feedback #2 the identity mock also holds a simulated Gov-Sim tenant, whose tokens fall under this rule (see below).

## Q8 — Is a valid token for an account that is not a hub user accepted as "signed in"? (FR-034)

**Context**: The first draft said a valid token for a person with no hub group, or for one of the 25 Gov-Sim mailbox accounts, is "recognised as signed in". FS-ACC-01's acceptance text says "A user without a role cannot open the app", and hub users and stakeholders are different people (D2; FS 2.1).

| Option | Answer | Implications |
|---|---|---|
| A | Refuse: only accounts that are hub users (a member of at least one hub group) are signed in; others get "not allowed" | Which groups are hub groups becomes a setting; Gov-Sim accounts cannot sign in; a hub user with no group is refused until F-009 adds them. |
| B | Accept as signed in; F-006 decides everything | Anyone with a tenant account gets a hub session. |
| C | Accept only listed accounts in the seed, and refuse the Gov-Sim accounts by name | Works in simulation but is a seed rule, not a rule the real tenant would have. |

**Recommended default**: A.

**Decision (product owner as security lead, G2 feedback #1)**: Option A. Refuse an account that is not a hub user.

**Applied**: new FR-034 (numbered after FR-033 so earlier numbers stay stable), Story 2 scenario 6, two edge cases, SC-008. Which groups are hub groups is a setting in the environment profile, named by the plan. Feedback #2 moved the Gov-Sim accounts out of this rule: they are refused as "not signed in" under FR-005, because they belong to a separate tenant. FR-034 and SC-008 now test a seeded Evoenergy account with no hub group.

## Q9 — Can a hub user sign out, and what stays in the browser? (FR-009)

**Context**: NFR-SEC-A09 asks only for time-out. A hub user on a shared workstation also needs to end their own session, and a later user must not see the earlier one's identity.

| Option | Answer | Implications |
|---|---|---|
| A | Sign-out is included; sign-out and a later sign-in as someone else leave nothing of the earlier user in the browser | One more button and one more test; closes the shared-workstation case. |
| B | Time-out only | Matches the baseline's words; leaves a signed-in session until it times out. |

**Recommended default**: A.

**Decision (product owner, G2 feedback #1)**: Default accepted (option A). Former assumption A-06 and proposal P-01 are closed.

## Mock tokens — may the backend accept a token issued by the identity mock? (FR-007)

**Context**: SIM-M365-04 says the identity mock issues "tokens that only the mocks accept". IT-102 needs a seeded user to sign in from the web app, so the backend must accept a mock token in simulated mode. The first draft wrote this as a sourced requirement; the reviewer asked for it to be confirmed.

**Decision (product owner, G2 feedback #1)**: The backend accepts mock tokens in simulated mode only, never in sandbox or live. Recorded in the spec as an approved decision.

## Q10 — Where does the invented name list come from? (FR-033, O-03) — added while applying G2 feedback #1

**Context**: Q2's answer says the directory records are generated "from the invented name list and the existing cast". The pack holds no invented name list today (Observed: `data/synthetic/name-screening.ts` has no list configured, and `persons/cast.json` has three government-side entries). The seed needs about 70 names (45 Evoenergy accounts and 25 Gov-Sim mailboxes). WVR-002 is not extended, so the coding agent may not write the list itself. Under baseline manifest decision 5, names are screened only against a test list of invented names, which F-048 builds.

**Why it matters**: Without the list, the generator for FR-024 has no names to draw on. It does not change what the spec requires, only who supplies one input, so it does not block G2.

| Option | Answer | Implications |
|---|---|---|
| A | A person supplies a fixed list of invented given names and family names as a generator configuration file; the script combines them deterministically | Matches SIM-DAT-01 ("a fixed made-up list") and Q2. Needs a person's time; the list is small. |
| B | Extend WVR-002 so the agent writes the name list only | Faster; reverses part of the Q2 answer and changes a human-owned waiver. |
| C | Wait for F-048 to deliver a name list with its screening | Delays the identity seed and every feature that signs in as a seeded user. |

**Recommended default**: A, before the tasks gate (G4), so the seed-build task has its input. Owner: product owner.

## G2 feedback #2 — decisions applied (`review/spec-feedback-2.md`, 2026-12-01)

Given by the product owner, who also holds the security lead role under WVR-001. No option table: each point was a decision, not a question.

| # | Decision | Applied in `spec.md` |
|---|---|---|
| 1 | Use the two-tenant model of SIM-TEN-02. The identity mock holds the 25 Gov-Sim accounts in a separate simulated tenant, so their tokens are refused as "not signed in" (wrong issuer) in simulated and sandbox mode alike. Move the Gov-Sim case from FR-034 and SC-008 to FR-005 and SC-002. The single-tenant fallback in SIM-TEN-02 is not used. This also answers, for this build only, SIM open question Q4 ("two tenants or one tenant with two domains"), which stays open with UST for the document. | FR-005, FR-024, Story 2 scenario 11, edge case "government mailbox account", Actors table, SC-002, coverage rows SIM-TEN-01, SIM-TEN-02, SIM Q4 |
| 2 | Every account kind has one expected outcome in every mode. | FR-035 (table of account kinds and outcomes by mode), Story 2 scenario 10, SC-009, coverage row SIM-DAT-10 |
| 3 | The seed holds at least one Evoenergy account with no hub group, recorded in the answer key, so SC-008 tests a real account. | FR-034, Story 2 scenario 6, Story 5 scenario 5, SC-004, SC-008 |
| 4 | The major projects lead, who leaves at T−45, has a disabled account at T and is refused. The new starter, who joins at T−30, is active. State which parts of content type 24 this seed holds and which F-009 adds. | FR-036, Story 2 scenarios 8 and 9, edge case "major projects lead", SC-001, SC-004, SC-009, coverage rows SYN 6.3 event C7 and SYN 8 content type 24 |
| 5 | Extend O-01 to `User.Read` and the backend scope; owner security lead; due G3. | FR-012, O-01 |
| 6 | Hand editing is not used for directory records; regeneration only. | FR-033, Story 5 scenario 10, coverage rows SYN-GEN-06, SYN-SEED-01 |
| 7 | Reword FR-007 and FR-032 as MUST NOT. | FR-007, FR-032 |

**Reviewer note (point 4)**: the split of content type 24 is the author's reading for the reviewer to confirm. This seed holds users, groups and memberships at T and each account's state at T (the leaver disabled, the new starter active). F-009 adds the joiner, mover and leaver changes applied while the mock runs, movers between scopes, acting roles and the one person in two scopes. The last three are placed in F-009 because they only mean something once groups are mapped to scopes (F-006, on which F-009 depends). If you want "one person in two scopes" seeded now as plain memberships, say so and FR-036 moves it.

**Reviewer note (point 1)**: the disabled leaver is refused at sign-in, before any token exists, so their outcome is "not signed in", the same as a Gov-Sim account but for a different reason. FR-035 records the reason for each.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/004-sign-in-with-entra/review/spec-feedback-1.md` | G2 feedback #1, 2026-12-01 | `3aeb0027b0f2` |
| `specs/004-sign-in-with-entra/review/spec-feedback-2.md` | G2 feedback #2, 2026-12-01 | `6b74ecaef5c7` |
| `specs/004-sign-in-with-entra/reviews/spec-review.md` | Independent spec review | `ea344fbaa03d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned (decisions 1 to 6) | `11ac1faacfb9` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/standards/graph-permission-register.yaml` | 2.7.0 | `dced54234737` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 1 Dec 2026 | `8becd454d0de` |
| `data/synthetic/persons/cast.json` | F-003 starter cast | `ec3a3bbcc567` |
| `data/synthetic/name-screening.ts` | F-003 | `eac4220550a8` |
