Ready for review

# G2 pack — F-037 Public Feeds and Consultation Portal Connectors — prepared by agent for human review (revision 3, after spec feedback 2)

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/037-public-feeds-and-consultation/spec.md` | `a241ec10b8927d2121f1ee6fa0746a5fa78a9915048e698b2d26edcc24956bca` |
| `specs/037-public-feeds-and-consultation/checklists/requirements.md` | `24a2afa8e282071b637853b63e4ed08b7b5c0712d765dc1c6964ec767f3146bf` |
| `specs/037-public-feeds-and-consultation/clarifications-pending.md` | `412fe7bc02091b939a4ca5411931992da6e084f9e0906149979d5ed5b367392a` |
| `.specify/feature.json` | `67716607234ab99f08a06d72a798f7c0f9c6b537bb6cb4e4967520d9c7cf62e9` |

Hashes from `python3 governance/scripts/check_gate.py --hash` (**Observed**). `review/impact.md` lists downstream effects (none inside this feature yet).

## 2. Summary in five lines

- F-037 specifies two read-only connectors that act as the service. CON-15 (SYS-013) reads directory changes, policy items and open consultations from approved public sources (SIM 5.4). CON-16 (SYS-023) reads a lodged submission's receipt, status and the consultation it answers from the consultation portal (SIM 5.5) and can never lodge anything (Decision Q1).
- Nothing in the hub changes because of a read (NFR-INT-04; FR-007 now "MUST NOT"). Only `public` values are sent: organisation, point in time, status filter and the portal's own receipt identifier, nothing else. Each connector reads only from an approved source list; live mode is refused in simulation.
- Each read returns every item exactly once across faults: throttled, slow, down, duplicate and malformed (IT-71 to IT-73). A failed read leaves the read position unchanged.
- The feeds mock and portal mock are built here, seeded by script from the pack. Every item carries one scope (Network for public items; the lodger's scope for submissions), General, a responsible person, and is readable only by the reading connector's service identity (Decision Q2). Minimum seed content includes the C8 role change at T−5 days and the B4 consultation open from T−8 months to T+21 days (re-confirmed in feedback 2). That consultation is one item with one identifier in both the policy-items and consultations reads (A-07). Each seeded item has an answer-key entry (SYN-KEY-06), written before the item (SYN-KEY-01).
- Out of scope: live use; SYN-SEED-06 (F-019); the FS-R2-14 and FS-R2-19 functions (F-044, F-045); FS-R2-05 tracker (OI-01); content type 13 drafts and review comments (OI-05); certification before live.

## 3. Trace coverage

**Observed** from the spec's coverage table: 85 rows. 54 covered, 19 covered in part or partial (each names its reason or carrier), 12 out of scope with reason and carrier. All brief IDs are present: CON-15 (covered), CON-16 (Partial: by Decision Q1 open consultations are read by CON-15; OI-02), SIM 5.4, SIM 5.5 portal and staff-directory rows (covered); SYN-SEED-01 to 05 (covered); SYN-SEED-06 (out of scope, F-019); SYN-KEY-06 (covered).

- Revision 3: no rows added. The SIM §8 steps 13 and 14 row now names FR-021 and US4-16 (step 14 is played by the `policy.publish` sample).
- Revision 2: SYN-KEY-01 and FS-ACC-03 rows added. SIM-PRN-13, SYN-CHK-18 and SYN-PRN-10 are now cited in the `src:` of FR-022 and FR-024.
- Out of scope: SIM 5.5 mail, meetings and correspondence rows; SIM-CON-09 and NFR-INT-12; SIM-MCK-02; SIM-M365-01 to 06; IT-40; SYN-SEED-06; SYN 9.6 access plants; FS-R2-05 (OI-01); NFR-INT-02; NFR-PRV-01 (F-044); BI-21 (F-047).

## 4. Review results

- **Observed**: independent review pass 1 raised 2 blocking and 9 worth-fixing findings, and spec feedback 1 decided all of them. Review pass 2 (`reviews/spec-review.md`) found 0 blocking and 2 worth-fixing points. Spec feedback 2 has the same text as feedback 1, and it settles both points: the B4 dates are re-confirmed (item 5), and the same-item question takes the most restrictive option (A-07). See section 6.
- **Observed**: `spec.md` has 0 `[NEEDS CLARIFICATION]` markers and 0 "assumed - pending review" lines (counted). The quality checklist passes on every item after iteration 2.
- **Observed**: the specify list in `prompts/author-self-check.md` was applied again after the edits: coverage rows each name a requirement and scenario or a reason; numbers restated (10 seconds, HTTP 429, five minutes [Proposed], T+21 days, T−8 months, T−5 days, T−42 days); integration touchpoints by SYS and CON IDs; AI flag No (no AI writes any content); sources carry path, version and hash.

## 5. Decisions, assumptions and open items

All five questions are decided in spec feedback 1 (coordinator acting for the product owner, delegation of 4 December 2026). `assumed=0 decided=5 open=0`.

| Question | Decision |
|---|---|
| Q1 Which connector reads consultations | Option A, recorded: CON-15 reads all three SIM 5.4 feeds; CON-16 reads receipt, status and the consultation answered; no portal consultations interface |
| Q2 Scope of public items | Option B: one scope, Network; General; the Network data steward responsible; readable only by the reading connector's service identity. Submissions keep the lodger's scope. Hub-record scope is F-044's and F-045's |
| Q3 Data classes | Option A: only `public` values sent. Receipt identifier is `public` for sending only (not published; the portal's own identifier) |
| Q4 Seed size | Option A: minimums per kind (FR-024) |
| Q5 Who writes new content | Option A: pack generator and templates; no AI; no waiver asked |

**Point for the compliance owner at G2**: the basis for classing the receipt identifier `public` for sending (FR-010, OI-04).

Assumptions added under the feedback's "most restrictive" rule:

- **A-06**: the re-derived fault fixtures keep Network and General and are readable only by the reading connector's service identity.
- **A-07**: the B4 consultation is one pack item with one identifier in both feeds. It is counted once and has one answer-key record naming both reads.

**Reviewer note** (B4 dates): review pass 2 offered a second reading (paper at T−8 months, consultation opening near T). It was not taken, because feedback 2 item 5 states T−8 months again. Showcase step 14 ("A consultation opens") is played by the `policy.publish` sample scenario (US4-16). The product owner may change the dates by change request.

Proposals for the product owner: **P-06** the consultation paper is a PDF read as its reference (link, title, file type, publication date); **P-07** submission statuses received, under review, closed.

| Open item | Owner | Due |
|---|---|---|
| OI-01: FS-R2-05 (submissions tracker) has no feature | Product owner | Replanning |
| OI-02: change requests so that Catalogue SYS-023 `purpose` ("Reads consultations and submissions") and the `features.yml` F-045 description ("Uses the consultation portal connector (CON-16)") match Decision Q1; SIM v1.5 §3.2 CON-16 row says the same. Until then F-045 plans against CON-15 | Product owner; Catalogue owner | Before F-045 plan |
| OI-03: real approved public sources and formats (SIM Q7) | Client | Before live |
| OI-04: receipt identifier class for SYS-023 (`general` if the Catalogue owner prefers) | Catalogue owner; compliance owner | G2 (compliance point) |
| OI-05: content type 13 submission drafts and review comments have no feature | Product owner | Replanning |
| P-01 to P-05: T−42 days split, consultation reference in receipt, privacy-impact run at plan, glossary terms, edge-case behaviours | Test lead; architect; compliance owner; glossary owner; tech lead | G3 / before F-044 specify |
| Assessments: D14 ring-fencing and residency; D11 connector specifications | Compliance owner; architect | Before G3 |
| Regulatory candidates REG-001, 002, 003, 009, 010 | Compliance owner | Open |

## 6. Changes since last submission

Not approved before. Revision 3 follows the second G2 reject (spec feedback 2, same text as feedback 1):

- All 12 feedback points re-checked; every one is still applied.
- Clarifications: new session "spec gate, feedback 2" records the re-confirmed B4 dates (with a reviewer note) and A-07.
- US2-3, FR-024: the B4 consultation keeps one item identifier in both feeds (A-07).
- US4-16, FR-021 `src:` and the coverage row for SIM §8 steps 13 and 14: showcase step 14 is played by the `policy.publish` sample (SIM §7.2).
- Assumptions: A-07 added; the assumptions table gains A-07 and a Decision row for the B4 dates.
- `clarifications-pending.md`: feedback 2 noted; Q2 option A reworded and marked rejected; Q4 notes A-07.
- Sources used: feedback 2 and review pass 2 added with their hashes. `review/impact.md` and `checklists/requirements.md` updated.

Revision 2 (after spec feedback 1):

- Q1 to Q5 recorded as Decisions (Clarifications, FR-003, FR-005, FR-010, FR-023 to FR-025, FR-027, stories 2 to 4 and 7, assumptions table, governance flags).
- Q2: "every placeholder scope" removed; one scope, Network (FR-025, US4-3, Actors row "Network scope data steward", governance flag, coverage row FS-ACC-03).
- Q1/OI-02: OI-02 rewritten with both source texts and IDs; CON-16 coverage row Partial.
- FR-007 reworded "Each connector MUST NOT have…".
- Q3/FR-010: receipt identifier basis stated; OI-04 added; data-classification row updated.
- FR-024, US2-3: B4 consultation T−8 months to T+21 days, also in the policy-items feed.
- FR-003, US2-2, Key entity: consultation paper as PDF reference (P-06).
- FR-024, US4-5, Key entity: policy item as a new pack kind; answer-key record first (SYN-KEY-01).
- FR-024, edge case, Key entity: statuses received, under review, closed (P-07).
- `src:` additions: SIM-PRN-13 (FR-022); SYN-CHK-18, SYN-PRN-10, SYN-KEY-01 (FR-024); FS-ACC-03 (FR-025).
- FR-022, SC-005, US4-1: SIM-MCK-14 marked [Proposed].
- Content type 13 coverage row: F-024 no longer named; OI-05 added.
- A-06 added; `clarifications-pending.md` rewritten with the decisions; `review/impact.md` added.

## 7. Agent self-check

- **Observed**: hashes above from `check_gate.py --hash`. Gate checks were not re-run: applying feedback is not a gated stage (`prompts/apply-feedback.md`).
- **Not run / not applicable**: build, test, lint, type check, security scan, residency and Graph-scope checks. This stage writes a specification only.
- No human-owned file was edited. Files written: `spec.md`, `clarifications-pending.md`, `checklists/requirements.md`, `review/impact.md` and this pack. No agent context file was updated.
- `INJECTION-SUSPECT`: none.

## 8. Recommendation

**Agent recommendation, not a decision**: the revised spec is ready for review at G2. Every feedback point is applied. The compliance owner's point on the receipt identifier (OI-04) and the change requests in OI-02 remain for people. No approval is inferred.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/F15-gate-pack-template.md` | F15 2.0.0 | `81efab523a1d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/standards/connector-framework-standard.md` | 2.7.0 | `9ec22835bc2e` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/harness/glossary.yaml` | 2.2.0 | `b6a9bbc541ef` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | Unversioned | `91a1c1d7b4cf` |
| `specs/037-public-feeds-and-consultation/review/spec-feedback-1.md` | Feedback 1 | `b842005ab3e2` |
| `specs/037-public-feeds-and-consultation/review/spec-feedback-2.md` | Feedback 2 | `d9a620f83772` |
| `specs/037-public-feeds-and-consultation/reviews/spec-review.md` | Review 2 | `900422043da9` |
| `specs/037-public-feeds-and-consultation/spec.md` | Revision 3 | `a241ec10b892` |
| `specs/037-public-feeds-and-consultation/clarifications-pending.md` | Revision 3 | `412fe7bc0209` |

Waiting for human decision on G2.
