# Pending Clarifications: Record Store Connector and Data Model

Eight questions. Q1 to Q5 were decided at the spec gate (Q1 refined by decision N2 at feedback #2); Q8 was decided in the G2 approval note; Q7 was decided at the plan gate (feedback #1, 2026-12-01); Q6 is open until G4. A recommended default is the agent's **Proposal**, not a decision.

The clarify step ran headless on 2026-12-01 (`prompts/clarify-headless.md`) and applied recommended defaults to Q1, Q2, Q3 and Q5. At the spec gate (`review/spec-feedback-1.md`, 2026-12-01) the product owner, who also holds the security lead and compliance owner roles under waiver WVR-001, decided Q1 to Q5 and three further points the independent review raised. `spec.md` has no `[NEEDS CLARIFICATION]` marker.

- **Decided** (Q1 to Q5, and the three gate decisions below): recorded in `spec.md` under `## Clarifications` and as **Decision** where applied.
- **Decided at G2** (Q8): the G2 approval note (2026-12-01) chose option B; recorded in `spec.md` as **Decision**.
- **Decided at the plan gate** (Q7, and the plan-gate points in `spec.md` under "Plan gate feedback #1"): product owner, 2026-12-01.
- **Decided at the tasks gate** (Q6): the SYS-006 catalogue entry has no request limit, so Story 6 scenario 10 and the headroom test move to F-036 (**Decision** DEC-F005-05, product owner, tasks gate feedback #1, 2026-12-01; CHK038 option A). F-005 builds the limiter and its unit test only. Applied in `spec.md` (Story 6 scenario 10, NFR-003, OI-03).

| Question | Decision status | Where in `spec.md` |
|---|---|---|
| Q1 Records seed content and size | **Decided**: option B with a canary minimum, refined by N2 (product owner, 2026-12-01) | Story 3 scenarios 12, 17; FR-038; FR-041; SC-002 |
| Q2 Archive only, or also hard delete | **Decided**: option A (product owner, 2026-12-01) | Story 1 scenario 8; FR-003; Edge Cases |
| Q3 Search by meaning | **Decided**: option A, F-028 carries it (product owner, 2026-12-01) | FR-002; Scope coverage row NFR-DAT-10 |
| Q4 Data classes the record store may receive (widened) | **Decided**: every class the hub holds (compliance owner, 2026-12-01); catalogue change OI-01 closed on the base branch (`bdacbb6`), which a person has merged into the feature branch | FR-011; Story 6 scenario 6; Scope coverage rows SYS-006, IT-48 |
| Q5 Two changes to the same record | **Decided**: option A (product owner, 2026-12-01) | Story 1 scenario 11; FR-043; Edge Cases |
| Q6 Record store request limit and peak load | **Decided** (DEC-F005-05, tasks gate feedback #1): moves to F-036; F-005 builds the limiter only | NFR-003; Story 6 scenario 10; Scope coverage rows NFR-PERF-10, CF-07 |
| Q7 Carrier for NFR-PRV-05 and DC-10 | **Decided**: option A, the product owner names a later MVP feature at the next replanning (product owner, plan gate feedback #1, 2026-12-01) | Scope coverage row NFR-PRV-05, DC-10; OI-04 |
| Q8 Scope of a link across two ring-fenced scopes | **Decided**: option B, visible only to a person who may see both scopes (product owner, G2 approval note, 2026-12-01) | Story 2 scenario 17; FR-014 (c) |

### Further decisions at the spec gate (product owner, 2026-12-01)

| Point raised by the review | Decision | Where in `spec.md` |
|---|---|---|
| Where a change is kept when the record store is slow or down | No queue and no copy (D12 holds). The change is not saved; the caller gets "unavailable" or "timed out" and is never told it was saved; the screen keeps the input (F-013) | Story 5; FR-005; SC-004; Edge Cases |
| Which records carry a scope and a sensitivity | Every record, from creation (refined by N1 below) | FR-014; Story 2 scenarios 14 to 17; SC-012 |
| N1 (feedback #2): one rule for scope and sensitivity | A record with no parent sent without a scope or sensitivity is refused (scenario 14 applies to these only). A child takes its parent's; a differing value sent is refused with bad data; a child is never more visible than its parent. A link takes the stricter of its artefact's and its person's | FR-014; Story 2 scenarios 14 to 17; Edge Cases; SC-012 |
| N2 (feedback #2): canary minimum | At least one canary in each record kind with a free-text field (interactions, commitments, issues, positions, risks, assessments), at Ministerial – restricted, and in each ring-fenced scope (Network, Retail-facing, as A-02 lists the record scopes). For links, a link to a canary-bearing restricted artefact counts, and the test checks the link is not returned | Story 3 scenario 17; FR-038; SC-002 |
| Class of responsible person, scope and sensitivity (compliance owner) | Responsible person `general-personal`; scope and sensitivity labels `general`; `security` for the change history only | Data and classification; FR-024 |

## Q1. Which hub records, and how many, the records seed holds in this feature

**Decision status**: **Decided** (product owner, 2026-12-01): option B, with a minimum. At least one record of each of the nine kinds for every combination of placeholder record scope (Network, Retail-facing; A-02) and sensitivity level (General, Sensitive, Ministerial – restricted). The records seed also holds at least one canary in each record kind that has a free-text field (interactions, commitments, issues, positions, risks, assessments), at the most restricted sensitivity level (Ministerial – restricted), and in each ring-fenced scope (Network and Retail-facing, the placeholder record scopes of A-02); for links, which have no free-text field, a link to a canary-bearing restricted artefact counts, and the test checks the link is not returned to a user who may not see that artefact (decision N2, feedback #2). The canary test fails when the seed holds fewer.

**Why it matters**: It sets how much generator work this feature carries and what the size test (FR-041) checks. It also draws the line between this feature and F-048.

**Context**: The records mock is seeded from "the hub records in 9.2: organisations, people, interactions, links, commitments, issues, positions, risks and assessments" (SYN §8.4). **Observed** on 2026-12-01: the current pack (`data/synthetic/generated/pack.json`, pack 1.0.0) and the current records seed (`data/synthetic/seeds/sys-006.json`) hold generic items only, not records shaped by FS §5.2 table. F-048 carries the Local pack at full size (10 organisations, 40 people, 150 interactions and every plant in SYN §9.6). The F-005 brief asks for the seed "built by script from the synthetic data pack" but does not say whether F-005 extends the pack.

**Where in the spec**: User Story 3 scenarios 12, 15, 17; FR-036 to FR-038, FR-041; SC-002, SC-011.

| Option | Answer | Implications |
|---|---|---|
| A | F-005 extends the pack generator to the full Local pack size for hub records now | Overlaps F-048; larger feature; F-048 then covers only name screening |
| B (recommended) | F-005 extends the pack generator so the pack holds hub records for every seeded table, and every records-mock plant: the 20 access plants, 2 fault fixtures and canaries in restricted or ring-fenced records. Count: at least one record per seeded table for each placeholder scope and sensitivity level, plus the plants. F-048 later brings the pack to Local size | Every connector test has data now; the size test (FR-041) checks the agreed counts; no overlap with F-048 |
| C | F-005 builds the records seed from the current pack as it is | Seed would not be table-shaped; access plants and most connector tests could not run; fails SYN §8.4 |
| Custom | Give the tables and counts | — |

**Consequence, now a requirement**: extending the generator gives a new pack version. Under SYN-SEED-04 a mock refuses a seed built from a different pack version, so every existing seed (24 in `data/synthetic/seeds/`, **Observed** 2026-12-01) is re-derived from the new pack in the same change: FR-037, Story 3 scenario 15, SC-011.

**Source**: SYN §8.4, §9.1, §9.2, §9.6, SYN-SEED-01, SYN-SEED-04 @ Synthetic Data Specification v1.3; F-048 entry in `features.yml`.

## Q2. Archive only, or also hard delete

**Decision status**: **Decided** (product owner, 2026-12-01): option A, archive only.

**Why it matters**: A hard delete is a destructive operation. Adding one before a disposal rule exists would break BRU-10 and NFR-DAT-05.

**Context**: The connector inventory says CON-08 "creates, reads, changes and searches hub records" (SIM §3.2). The records mock row says the mock offers "create, read, change, delete and search" (SIM §5.16). BRU-10 says "Records are archived, not deleted, except under an approved disposal rule", and the S&E lead has "Soft delete" (FS §2.2). No disposal rule is approved yet (NFR-DAT-03 to NFR-DAT-05).

**Where in the spec**: User Story 1 scenario 8; FR-003; Edge Cases.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | The connector offers archive only (a change that hides the record from default views and keeps its history). The records mock keeps a delete operation because the real interface has one, but the connector does not call it | Matches BRU-10 and the inventory; disposal is added later with its approval step |
| B | The connector also offers hard delete, used only under an approved disposal rule | Adds a destructive operation before any disposal rule exists |
| C | The connector offers hard delete for drafts only (BRU-03: drafts are private to their owner) | Needs a rule for which records count as drafts |
| Custom | Describe the rule | — |

**Source**: SIM §3.2, §5.16 @ Integration Simulation Specification v1.5; BRU-10, FS §2.2, FS-REG-01 @ Functional Specification v1.5; NFR-DAT-05 @ Non-Functional Specification v1.5.

## Q3. Search by meaning

**Decision status**: **Decided** (product owner, 2026-12-01): option A. Keyword search here; search by meaning is carried by F-028. **Still to do**: **Observed**: F-028's backlog entry ("FS section 6.13") does not list NFR-DAT-10; the product owner adds it (spec P-03).

**Why it matters**: Search by meaning needs an AI or semantic index. That brings NFR-AI-11, NFR-AI-12 and review E09 into whichever feature carries it.

**Context**: NFR-DAT-10 says "Search shall work across interactions, commitments, issues, risks, stakeholders and positions, by keyword and by meaning." Search by meaning would rely on an AI or semantic index; MVP AI is Copilot Studio on Dataverse and SharePoint, with no separate AI index (FS D7). No backlog entry names NFR-DAT-10.

**Where in the spec**: FR-002; Scope coverage row NFR-DAT-10.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | F-005 provides keyword search through the record store as the user; search by meaning is carried by F-028 (Ask in plain English and Copilot assistant) | Keeps AI out of this feature; F-028 must list NFR-DAT-10 |
| B | F-005 also provides search by meaning through the record store's own search | Adds an AI-dependent behaviour; NFR-AI-11, NFR-AI-12 and E09 apply to this feature |
| C | F-013 (Record screens framework) carries search by meaning | Screens feature takes on a backend search behaviour |
| Custom | Name the feature | — |

**Source**: NFR-DAT-10 @ Non-Functional Specification v1.5; D7 @ Functional Specification v1.5; `features.yml`.

## Q4. Which data classes the record store may receive (widened at the spec gate)

**Decision status**: **Decided** (compliance owner, 2026-12-01), wider than the options below. The record store (SYS-006) is the system of record and is an approved target for every data class the hub holds: `public`, `general`, `general-personal`, `opinion`, `sensitive`, `restricted` and `security`. No other connector target receives `opinion` or `restricted` data without its own decision. **Still to do**: the catalogue entry is a human-owned file; a person adds `public` to SYS-006's `data_classes` before G3 (spec OI-01). The agent does not edit it.

**Why it mattered**: Without `public`, the connector's data class filter drops organisation names before they reach the record store. The independent review also found that the standard's handling table says `opinion` is sent to a connector target only if "the compliance owner approves the target", and `restricted` is "No"; the catalogue alone could not settle that.

**Context** (**Observed** on 2026-12-01):
- Integration catalogue, SYS-006: `data_classes: ["general", "general-personal", "opinion", "sensitive", "restricted", "security"]`. `public` is not listed.
- Data Classification and Privacy Standard, class table: "`public` | Already published | Organisation name, published policy title". Handling table: `opinion` "No, unless the compliance owner approves the target"; `restricted` "No".
- Connector framework standard, CF-09: "Before sending, the connector drops any field whose data class the target is not allowed to receive (IA-16), and logs that it did."

**Where in the spec**: FR-006; FR-011; Story 6 scenario 6; Integration touchpoints; Scope coverage rows SYS-006, IT-48; proposal P-05; open item OI-01.

The options as first offered (for the record):

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | The catalogue owner adds `public` to SYS-006's data classes | One register edit by a person; the connector sends organisation names as `public`; IT-48 tests all seven allowed classes |
| B | A written rule says a target approved for `general` may also receive `public` (the lower class) | Needs a change to CF-09 or the Data Classification Standard; affects every connector, not just CON-08 |
| C | Organisation name is classed `general` in this hub, not `public` | Changes the Data Classification Standard's example; needs the compliance owner |
| Custom | Describe the rule | — |

**Source**: SYS-006 @ `governance/semantics/integration-catalogue.yaml` v2.7.0; class table @ Data Classification and Privacy Standard v2.4.0; CF-09 @ Connector framework standard v2.7.0; IT-48, SIM-MCK-10 @ Integration Simulation Specification v1.5.

## Q5. Two changes to the same record

**Decision status**: **Decided** (product owner, 2026-12-01): option A. A change based on an out-of-date copy is refused with "conflict".

**Why it matters**: It decides whether a user's saved change can be overwritten without anyone knowing. It also decides what the records mock must copy and which test the connector needs. No baseline rule says what happens. **Observed**: a search of the functional, non-functional and integration simulation specifications and the connector framework standard on 2026-12-01 found "conflict" only as an error name.

**Where in the spec**: User Story 1 scenario 11; FR-043; FR-032 (rule list); Edge Cases.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | A change based on a copy read before another saved change is refused with "conflict"; the earlier change stays; nothing is overwritten silently | Matches "never lose an item" (NFR-INT-03); the mock copies the check; the screen (F-013) tells the user and lets them re-apply |
| B | The last change saved wins | Simpler, but the earlier user's change is lost without notice |
| C | Only some fields (for example opinion fields) are checked | Needs a per-field rule no source gives |
| Custom | Describe the rule | — |

**Source**: SIM-CON-04 @ Integration Simulation Specification v1.5; CF-08 @ Connector framework standard v2.7.0; NFR-INT-03 @ Non-Functional Specification v1.5.

## Q6. The record store's request limit and the peak load

**Decision status**: **Decided** (DEC-F005-05, product owner, tasks gate feedback #1, 2026-12-01). The catalogue has no limit, so the headroom measure moves to F-036 (CHK038 option A); options A and B below are not taken in F-005. Raised by the independent review (Worth fixing, Story 6 scenario 10).

**Why it matters**: NFR-003 requires 50% headroom on the record store's request limit at peak, and CF-07 requires the connector to enforce the catalogue's rate limit. Without a number for the limit and a definition of peak, the request usage test has nothing to compare against and the connector has no limit to enforce.

**Context** (**Observed** on 2026-12-01):
- NFR-PERF-10: "Flows and integrations shall stay within platform request limits with 50% headroom at peak." Verification: "Request usage report." No value is given.
- CF-07: "Rate limits from the integration catalogue are enforced in the connector, not left to the target." The SYS-006 catalogue entry has no rate limit field.
- CF-21: evidence for platform limits comes from real services only. The simulated run is early warning.

**Where in the spec**: NFR-003; Story 6 scenario 10; Scope coverage rows NFR-PERF-10, CF-07; open item OI-03.

| Option | Answer | Implications |
|---|---|---|
| A (not taken in F-005; F-036 may take it) | The architect records the record store's published request limit for the licence in use and a peak load (requests per user per minute and number of concurrent users) in the SYS-006 catalogue entry; the CON-08 connector specification cites it | One register edit by a person; the connector enforces a stated limit; the simulated run checks 50% of it as early warning; sandbox or F-036 gives the evidence |
| B | The connector specification (D11) holds the limit and peak, not the catalogue | No catalogue change, but CF-07 points at the catalogue, so the standard and the specification disagree |
| C | Defer the headroom measure to F-036 and remove Story 6 scenario 10 here | Smaller feature; the connector would ship with no enforced limit until F-036 |
| Custom | Give the values and where they are recorded | — |

**Source**: NFR-PERF-10, NFR-INT-11 @ Non-Functional Specification v1.5; CF-07, CF-21 @ Connector framework standard v2.7.0; SYS-006 @ integration-catalogue.yaml v2.7.0.

## Q7. Which feature carries NFR-PRV-05 and DC-10

**Decision status**: **Decided**, option A (product owner, plan gate feedback #1, DEC-F005-12, 2026-12-01): the product owner names a later MVP feature at the next replanning (`review/replanning-items.md`); no F-005 design depends on it. Raised by the independent review (Worth fixing, Scope coverage).

**Why it matters**: NFR-PRV-05 is an MVP requirement: "The hub shall support finding, correcting and exporting all records about a named individual on request." DC-10 adds: "New tables are added to that procedure." This feature adds every hub table, but no backlog entry lists NFR-PRV-05 (**Observed**: a search of `features.yml` on 2026-12-01 found none), so no feature builds the procedure the tables must be added to.

**Where in the spec**: Scope coverage row NFR-PRV-05, DC-10; open item OI-04.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | The product owner names a later MVP feature to carry NFR-PRV-05 and adds it to that feature's backlog entry; F-005's job is that every table and every field class is listed (Data and classification), so the procedure can reach them | No change to F-005's size; the MVP requirement gets a carrier |
| B | F-005 carries NFR-PRV-05: a find, correct and export operation for one person's records through the connector | Larger feature; adds an export surface and a ring-fencing assessment (D14) for it |
| Custom | Name the feature | — |

**Source**: NFR-PRV-05 @ Non-Functional Specification v1.5; DC-10 @ Data Classification and Privacy Standard v2.4.0; `features.yml`.

## Q8. Which scope is stricter when a link joins an artefact and a person in different ring-fenced scopes

**Decision status**: **Decided** (product owner, G2 approval note, 2026-12-01): option B. A link whose artefact and person are in different ring-fenced scopes is visible only to a person who may see both scopes; a link sent with any other value is refused with bad data. Raised while applying spec gate feedback #2 (decision N1 (c)).

**Why it matters**: N1 (c) says a link takes the stricter of its artefact's and its person's scope and sensitivity. Sensitivity levels are ordered (General, Sensitive, Ministerial – restricted), so the stricter one is clear. Scopes (Network, Retail-facing) are not ordered, so for a Network interaction and a Retail-facing person no source says which is stricter. A wrong default could show a ring-fenced link to the other side (REG-001).

**Where in the spec**: Story 2 scenario 17; FR-014 (c); Scope coverage row FS-ACC-04; open item OI-05.

| Option | Answer | Implications |
|---|---|---|
| A (recommended) | Such a link is refused with a bad-data error: a link never crosses two ring-fenced scopes | No link is visible to the wrong side; the cost is that a cross-scope relationship cannot be recorded as a link until a person decides otherwise |
| B | The link is visible only to a user who may see both scopes (for example Executive, both scopes) | Records the relationship; the rule needs a "both scopes" test in the records mock and the store |
| Custom | Give the rule | — |

**Source**: FS-ACC-03, FS-ACC-04 @ Functional Specification v1.5; REG-001 @ domain-overlay-applicability.md v2.4.0; N1 (c), spec gate feedback #2.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `54fc883f1800` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `features.yml` | Draft backlog | `9dd2af7a712e` |
| `data/synthetic/generated/pack.json` | F-003 pack 1.0.0 | `5ee52109a9e0` |
| `data/synthetic/seeds/sys-006.json` | F-003 pack 1.0.0 | `86898f80d273` |
| `prompts/clarify-headless.md` | Unversioned | `797df6c20224` |
| `specs/005-record-store-connector-and/review/spec-feedback-1.md` | Spec gate feedback #1, 2026-12-01 | `de9543c59cae` |
| `specs/005-record-store-connector-and/review/spec-feedback-2.md` | Spec gate feedback #2, 2026-12-01 | `382e2c88cbc2` |
| `specs/005-record-store-connector-and/reviews/spec-review.md` | Independent review, pass 1 | `6d15d536db49` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
