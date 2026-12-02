Ready for review

# G2 pack — F-005 Record Store Connector and Data Model — prepared by agent for human review

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/005-record-store-connector-and/spec.md` | `8577647893c18d742ba4eeeb8b7754cf9cfd7cc54b60e99f01fd7bb1f882f7b4` |
| `specs/005-record-store-connector-and/checklists/requirements.md` | `fc1af50767705643929035fab724dfa0b6c5476d2a9028a33aeee4dd419ab6ba` |
| `specs/005-record-store-connector-and/clarifications-pending.md` | `50a20141dd9254dd845b984644bf18c1ba488c29760e2ad97f7b47f6336d64bf` |
| `specs/005-record-store-connector-and/review/impact.md` | `f520c0fbf550c3b7c9c46d9131ec4415bd2dcd4bea8e20b1226e3fdd488d377b` |
| `.specify/feature.json` | `7f433804b22373de5126037f11c6aa977fd7f45e19f2f9a795cdd5f0549896e8` |

## 2. Summary in five lines

- F-005 specifies how hub records are created, read, changed and searched in the record store (SYS-006 / CON-08) as the signed-in user, so the store's own row and column rules protect them.
- It holds the FS §5 data model: the Foundation and MVP tables, roles held only on links (D2), one scope and one sensitivity on **every** record under one rule (no parent: refused when missing; child: takes the parent's and a differing value is refused; link: the stricter of its artefact's and its person's), the link rules FS-DM-01 to FS-DM-09, all nine valued §5.4 default settings, and a data class for every §5.2 key field (nine still to classify).
- A change is saved exactly once or reported as not saved ("throttled", "timed out", "unavailable"); the connector keeps no queue and no copy (D12).
- The records mock copies the real interface and a copy of the access rules; the records seed is built by script from the pack with 20 access plants, 2 fault fixtures and a canary minimum (one per record kind with a free-text field, at Ministerial – restricted, in each of Network and Retail-facing, plus a link to a canary-bearing restricted artefact), every existing seed is re-derived from the new pack version, and every seeded item has an answer-key entry (SYN-KEY-06).
- Screens, and access rules beyond what the store itself enforces, are F-006, F-013 and later features.

## 3. Trace coverage

**Observed** from the spec's coverage table: 111 rows. 86 covered, 16 partial, 9 out of scope; each partial and out-of-scope row names its reason or carrier.

- Out of scope: FS §5.2 Release 2 tables (F-044 to F-046), SIM-CON-09 and NFR-INT-12 (certification before live, client only), SIM-MCK-02 (mock host, F-011), SYN-SEED-06 (assistant seed, F-019), NFR-DAT-05 (disposal), NFR-PRV-05 and DC-10 (carrier open, Q7), screens, access rules beyond the store (F-006).
- Partial: FS-ACC-03, 04, 05, NFR-RF-01, NFR-PRV-04, IT-30, IT-34 (store part only); FS-DM-09 (directory sync, F-004 and F-009); BRU-10 (archive only); FS-REG-01 and FS-REG-03 (F-014); FS-ADM-02 (F-034); NFR-DAT-10 (meaning search, F-028); NFR-PERF-03 and 09 (load test, F-036); SYN §9.1, §9.2 (Local size, F-048); NFR-PERF-10 and CF-07 (Q6).

## 4. Review results

- **Observed**: independent E01 review pass 1 (`reviews/spec-review.md`) raised 6 blocking and 10 worth-fixing findings. Feedback #1 decided the blocking ones; all are applied. Each worth-fixing item is applied: seeds re-derived (Story 3 scenario 15, SC-011), every §5.2 key field classed or listed to classify with an owner (OI-02), missing coverage rows added (SIM-MCK-02, 03, 07, NFR-PRV-05, DC-10, CF-07, CF-09), request-limit result labelled early warning (Q6), CON-08 time limit under 10 seconds, throttling stated as the caller's error, search measure set at 100 queries as early warning, direct identifier added to Story 3 scenario 7, create and archive added to Story 1 scenario 4, and this pack regenerated.
- **Observed**: the quality checklist passes on every item; `spec.md` has no `[NEEDS CLARIFICATION]` marker.
- **Reviewer note in the spec**: the review asked for a marker for the request limit; the feedback asked for none. It is recorded as open question Q6 instead.
- **Not run**: a second independent review of this revision.

## 5. Decisions recorded, and what is still open

Decided by the product owner (also security lead and compliance owner under WVR-001) on 2026-12-01:

| Item | Decision |
|---|---|
| Q1 records seed | Option B; the canary minimum is refined by N2 below |
| N1 scope and sensitivity (feedback #2) | One rule: a record with no parent sent without scope or sensitivity is refused (Story 2 scenario 14 only); a child takes its parent's and a differing value is refused with bad data; a link takes the stricter of its artefact's and its person's, so a link to a restricted person is not findable by anyone who may not see that person |
| N2 canary minimum (feedback #2) | At least one canary in each record kind with a free-text field (interactions, commitments, issues, positions, risks, assessments), at Ministerial – restricted, and in each ring-fenced scope (Network, Retail-facing); for links, a link to a canary-bearing restricted artefact counts and the test checks it is not returned; the canary test fails with fewer |
| Q2 delete | Archive only |
| Q3 search by meaning | Keyword search here; meaning search is F-028 |
| Q4 data classes (widened) | SYS-006 is an approved target for every class the hub holds; no other target gets `opinion` or `restricted` without its own decision |
| Q5 concurrent change | Refused with "conflict" |
| Slow or down store | No queue, no copy; caller gets "unavailable" or "timed out"; screen keeps the input (F-013) |
| Scope and sensitivity | Every record, from creation; refined by N1 |
| Classification | Responsible person `general-personal`; scope and sensitivity `general`; `security` for change history only |

Open, each for a person before G3:

| Item | Owner | Due |
|---|---|---|
| OI-01: add `public` to SYS-006 `data_classes` in `governance/semantics/integration-catalogue.yaml` (human-owned) | Architect (catalogue owner) | Before G3 |
| OI-02: classify nine free-text fields (Interaction summary, decisions, outcomes; Issue description; Commitment description, closure note; Risk actions; Capture Item proposed summary and fields; Briefing Pack body; AI Suggestion suggested value; Knowledge Session transcript link; Migration Row row data) and confirm the Proposal classes | Compliance owner | Before G3 |
| Q6 / OI-03: record store request limit, peak load, catalogue rate limit (recommended: A, in the catalogue) | Architect | Before G3 |
| Q7 / OI-04: carrier for NFR-PRV-05 and DC-10 (recommended: A, name a later MVP feature) | Product owner | Before G3 |
| Q8 / OI-05: which scope is stricter when a link joins an artefact and a person in different ring-fenced scopes (recommended: A, refuse such a link) | Product owner | Before G3 |
| P-03: add NFR-DAT-10 to F-028's backlog entry | Product owner | Before F-028 specify |
| P-04: glossary `interaction_status` differs from FS §5.2; the spec follows the FS | Glossary term owner | Before G3 |
| P-08: 100 queries for the simulated search measure | Tech lead | G3 |
| A-02 placeholder scopes (FS O3); A-03 placeholder client role (FS O2) | Compliance owner; Evoenergy S&E via product owner | Before client release (G7) |
| Assessments: D14 ring-fencing and residency; D12 privacy and automated decisions; D11 connector specification for CON-08; E09 AI touchpoints | Compliance owner; architect; security lead | Before G3 |
| Regulatory rows REG-001, 002, 003, 004, 007, 009: candidates only | Compliance owner | Open |

## 6. Changes since last approval

No earlier approval. Changes since the first G2 pack: feedback #1 applied as above. Feedback #2 applied: N1 and N2 recorded as decisions with owner and date; Story 2 scenarios 14 and 15 rewritten and 16 and 17 added; Story 3 scenario 9 put on its own line and scenarios 12 and 17 updated; FR-014, FR-038, SC-002, SC-012, Edge Cases, Scope coverage, Assumptions and proposals (P-09, P-10, OI-05) and `clarifications-pending.md` (Q1 updated, Q8 added) brought into line. Scope coverage counts are unchanged (111 rows; 86 covered, 16 partial, 9 out of scope). **Reviewer note**: A-02 lists four placeholder scopes but splits records only between Network and Retail-facing, so only those two count as ring-fenced for N2. `review/impact.md` lists what the plan must pick up (no plan, data model, contracts or tasks exist yet, so none is invalidated).

## 7. Agent self-check

- **Observed**: `python3 governance/scripts/check_gate.py --baseline` passed. `--gate G1` passed. Waiver WVR-001 is in force until 2027-03-31. G2 was not checked; it is the gate under review.
- **Observed**: `shasum -a 256` produced the hashes in section 1.
- **Observed**: the `prompts/author-self-check.md` specify list was applied to this revision; it added the CF-09 coverage row.
- **Not run / not applicable**: build, test, lint, type check, security scan, residency and Graph-scope checks. This stage writes a specification only.
- No human-owned file was edited. `INJECTION-SUSPECT`: none.

## 8. Recommendation

**Agent recommendation, not a decision**: the spec is ready to approve at G2. OI-01 to OI-04 must be settled before G3; OI-01 and Q6 option A each need a person to edit the human-owned catalogue. No approval is inferred.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/F15-gate-pack-template.md` | F15 2.0.0 | `81efab523a1d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `54fc883f1800` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `specs/005-record-store-connector-and/spec.md` | Draft, 2026-12-01, after feedback #2 | `8577647893c1` |
| `specs/005-record-store-connector-and/clarifications-pending.md` | Draft, 2026-12-01, after feedback #2 | `50a20141dd92` |
| `specs/005-record-store-connector-and/review/spec-feedback-1.md` | Feedback #1 | `de9543c59cae` |
| `specs/005-record-store-connector-and/review/spec-feedback-2.md` | Feedback #2 | `382e2c88cbc2` |
| `specs/005-record-store-connector-and/reviews/spec-review.md` | Review pass 1 | `6d15d536db49` |

Waiting for human decision on G2.
