Ready for review

# G2 pack — F-011 Azure Hosting as Code — prepared by agent for human review

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/011-azure-hosting-as-code/spec.md` | `886086e6207d440607b4171a746f43bd8486a12692974b653de3e954257084e6` |
| `specs/011-azure-hosting-as-code/checklists/requirements.md` | `803c4f65165b9c65589419c825b857516b47a295b66ba6b1df0460e99c434f49` |
| `specs/011-azure-hosting-as-code/clarifications-pending.md` | `5cb9572c0a3552b45bf82bdd5b404d7efd4ea691476744890d03cb6fa603b5eb` |
| `.specify/feature.json` | `9f0cfe67cab609ca0414a97444aae047ee77db7928c1ca3e47507dd11e4cb370` |

Supporting, not for approval: `specs/011-azure-hosting-as-code/review/impact.md` (`6494616e2625`).

## 2. Summary in five lines

- One set of infrastructure code describes the hosting for the web app, the backend-for-frontend, the background service and, in the UST profile, the mock hub. Every environment value comes from an environment profile, so a client site later needs a new profile and no code change (decision 6, NFR-ARC-10).
- Each environment in a profile has a type (*Development*, *Test*, *UAT*, *Production*) and a network posture (*private*, *service-restricted*). The mock hub carries the same fields wherever a rule applies.
- A profile check accepts, reports *not ready to deploy*, or refuses (refused wins over placeholders). It refuses a non-Australian or missing region, a secret, a mock hub in a client profile, a *Production*-type environment in the UST profile whatever its name, a client profile that is not private or lacks one of the four types, and a literal identifier or mailbox address where a named reference is required.
- Hosting rules from AZ-01 to AZ-18: managed identities, one published entry point, a private mock hub, deny-by-default network, five tags, budgets with alerts at 70% and 90%, one log store per environment and one for the mock hub (none shared) plus the CON-13 mock path, group-only access with no write assignment in the hosting description (a person makes the eligible just-in-time assignments in the tenant), and a deploying identity limited to its environment, with the mock hub's identity granting the mock key read access.
- A proposed UST profile under `infra/` covers SIM-DEV, SIM-INT, SIM-DEMO and the mock hub, with named references for real identifiers and 12 placeholders. No agent applies, deploys, signs in or writes `environments/`.

## 3. Trace coverage

**Observed**: The scope coverage table lists AZ-01 to AZ-18 individually, decision 6, decisions D-01 to D-11, and every baseline ID the spec cites (NFR-ARC, NFR-AVL, NFR-SEC including A13, NFR-LIC, NFR-INT, SIM-MCK, SIM-TEN, SIM-ENV, FS-ACC-10, FO, DC-02, DC-13). Each row names its requirement and acceptance scenario, or the reason it is out and the feature that carries it. FR-001 to FR-027 each have an acceptance scenario.

**Out, carried by a feature to be added**: AZ-12, the pipeline part of AZ-13, and NFR-ARC-05 go to a deployment feature the product owner adds at the next replanning (D-03).

**Out, with a carrying feature**: AZ-03 and NFR-AI-01 go to F-019. The hub's code that sends security events (AZ-17, NFR-SEC-L02) goes to F-008, which carries CON-14 and CON-13 only. Content security policy content goes to F-010. Recovery-time evidence (NFR-AVL-04) is collected at F-036. The rest of NFR-AVL-12 is proposed for F-010, F-005 and F-012 (P-05).

**Not covered, no carrying feature (tenant-side set-up, P-06)**: (1) the eligible, time-limited just-in-time assignments to the named groups in the UST tenant (AZ-07, NFR-SEC-A05, NFR-SEC-A13, FS-ACC-10; D-09); (2) the Power Platform and SharePoint parts of NFR-ARC-02 and SIM-TEN-03. A person makes these in the tenant. Both are listed for the product owner at the next replanning; neither blocks F-011.

## 4. Review results

- **Observed**: All 16 quality items in the requirements checklist pass. No `[NEEDS CLARIFICATION]` marker remains in `spec.md`.
- **Observed**: The independent review pass 1 raised 5 blocking and 12 worth-fixing findings; pass 2 (`reviews/spec-review.md`) found all of pass 1 fixed, raised 2 blocking and 2 worth-fixing findings. Each is addressed in the current spec through decisions D-08 to D-11; see section 6.
- **Not run**: A third independent review of this version.

## 5. Assumptions and open questions

No question is open. Q1 to Q5 are decided (D-01 to D-05), A-05 is decision D-06, the FR-008 Production rule is decision D-07, and the second review's points are D-08 to D-11, all by the product owner on 2026-12-01 under WVR-001.

| Item | Owner | Status |
|---|---|---|
| A-01: F-002 provides the mock package and local start; F-001 provides `infra/` and the check pipeline | Architect | G3 |
| A-02, A-03: regions only in their exact code form; the recovery region may equal the primary | Compliance owner, architect | G3 |
| A-04: content security policy content belongs to F-010 | Architect | G3 |
| P-01: add "environment profile", "mock hub", "environment type" and "named reference" to the glossary | Glossary term owners | Before G3 |
| P-02: owners, alert recipients and access groups are groups or role mailboxes, never individuals | Compliance owner | G3 |
| P-03: proposed regions `australiaeast` (primary) and `australiasoutheast` (recovery) | Compliance owner | G3 |
| P-04: SIM-DEV is *Development*, SIM-INT is *Test*, SIM-DEMO is *UAT* | Product owner | G3 |
| P-05: the rest of NFR-AVL-12 is carried by F-010, F-005 and F-012 | Product owner | Next replanning |
| D06 classification of the new profile fields (DC-02); D14 residency part; D13 cost model with both network postures | Compliance owner, cost owner | Before G3 |
| Applicability of REG-002, REG-005 and REG-010 | Compliance owner | Not decided by this pack |
| Budget amounts per environment and the mock hub (NFR open item N25) | Cost owner | Placeholders until supplied |
| A deployment feature for AZ-12, AZ-13 (pipeline part) and NFR-ARC-05 (D-03) | Product owner | Next replanning |
| P-06: tenant-side set-up done by a person: the eligible just-in-time assignments to the named groups (D-09), and the Power Platform and SharePoint parts of NFR-ARC-02 and SIM-TEN-03 | Product owner | Next replanning |

## 6. Changes since last pack

The second G2 pack was rejected (feedback 2). Changes to `spec.md`, `clarifications-pending.md` and the checklist:

- Decisions table D-08 to D-11 with owner and date.
- FR-016 and Story 3 scenario 9: one log store per environment, in its own subscription, and one for the mock hub; none shared (D-08). FR-009 unchanged. D-02 points to D-08.
- FR-018 and Story 3 scenario 11: the hosting description makes no write assignment to any group; a person in the tenant makes the eligible assignments (D-09). Rows AZ-07, NFR-SEC-A05, NFR-SEC-A13 and FS-ACC-10, and this pack, now say F-008 carries CON-14 only. New P-06 lists the tenant-side set-up for the next replanning.
- FR-026, FR-011, Story 3 scenario 12, SIM-MCK-04 row: the mock hub's deploying identity grants each environment's components read access to the mock key, taking their identities from the profile (D-10).
- FR-025, SC-008, Story 1 scenarios 14 and new 16, NFR-SEC-D07 row: the security-event destination of a *client* profile is a named reference, and mail-domain-shaped values are refused (D-11).
- `review/impact.md`, the checklist (Story 1 now has 16 scenarios) and this pack regenerated.

Earlier, after feedback 1, the changes to `spec.md` were:

- Decisions table D-01 to D-07 with owner and date; all five clarification markers replaced by the decided rules.
- FR-003: environment type, network posture and deploying identity per environment; the mock hub holds the same fields wherever a rule applies. FR-008, FR-015 and Story 1 scenario 6 depend on the type. New Story 1 scenarios 10 to 15.
- FR-011: the mock key is held once in the mock hub's key vault and read by each caller's managed identity.
- New FR-025 (named references), FR-026 (deploying identity rights), FR-027 (four types in a client profile); new SC-008.
- Review "Worth fixing" items: "infrastructure code" defined (FR-002, SC-003); SIM-ENV-05 kept only against FR-022; NFR-ARC-04 and NFR-AVL-12 rows "In, partly"; NFR-SEC-A13 row added; A-01 source corrected; SC-005 reworded; FR-005 refused wins; FR-020 says the log store is not a placeholder and SC-004 counts 12 placeholders; FR-023 and the Coding agent row require the plan to list new resource types and cost for G3; FR-010 keeps alert recipients inside the owning organisation.

## 7. Agent self-check

- **Observed**: `python3 governance/scripts/check_gate.py --baseline` passed.
- **Observed**: `python3 governance/scripts/check_gate.py --gate G0 --gate G1` passed (waiver WVR-001 in force until 2027-03-31).
- **Observed**: the hashes in section 1 were computed with `shasum -a 256` after the last edit to those files. `check_gate.py` was not re-run in this session.
- **Not applicable**: build, test, lint, type check, security scan, residency scan and Graph-scope scan. This stage changes no code, infrastructure or permission.
- **Observed**: No human-owned file was edited, nothing was written under `environments/`, and nothing was applied or signed in to. `INJECTION-SUSPECT`: none.

## 8. Recommendation

**Agent recommendation, not a decision**: G2 can be reviewed. The second review's four points are applied as decisions D-08 to D-11 and are narrow, but a third independent pass is still worthwhile. No approval is inferred.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/F15-gate-pack-template.md` | F15 2.0.0 | `81efab523a1d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/standards/azure-hosting-standard.md` | 2.7.0 | `956cd05f974a` |
| `governance/standards/finops-cost-standard.md` | 2.7.0 | `bdc75aea7663` |
| `governance/agentic/agent-authority-matrix.md` | 2.7.0 | `66d11203c91d` |
| `specs/011-azure-hosting-as-code/review/spec-feedback-1.md` | G2 feedback 1 | `b9ead13378a7` |
| `specs/011-azure-hosting-as-code/review/spec-feedback-2.md` | G2 feedback 2 | `d48a68b0dc22` |
| `specs/011-azure-hosting-as-code/reviews/spec-review.md` | Pass 2 | `227ee398d6d2` |
| `specs/011-azure-hosting-as-code/spec.md` | Draft, 2026-12-01, after feedback 2 | `886086e6207d` |

Waiting for human decision on G2.
