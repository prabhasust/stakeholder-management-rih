# Ring-fencing and residency assessment (D14): AI capture (inbound) (F-020)

**Ready for review (G3).** Drafted for the compliance owner, who decides (section 5). Findings only: this file does not state that an obligation is met. Placeholder scopes Network and Retail-facing. Names are those of `data-model.md` §1.

## 1. Surfaces

| Surface | Role | Action | Scope | Sensitivity | Column security | Refusal test |
|---|---|---|---|---|---|---|
| AI proposal on the review (`requestCaptureProposal`) | capture roles (F-018 FR-040); owner only | view own item; ask once | item owner-only; every proposed person, organisation, topic and owner checked as the user with F-006's one decision (PC-01 to PC-04), at store time and every view | as the capture item; access-log entry for restricted or ring-fenced items | sentiment only with the column profile (PC-09) | T-PRP-06, T-CHK-01, T-SEN-02 |
| Draft commitments (inside the proposal) | capture role **and** commitment create right | accept at confirm | owner proposed only if an internal person among the source people who passes `mayOwnRecord` | as the item until confirm; then F-021's | none | T-DRF-02, T-DRF-03 |
| "Not a known stakeholder" names | owner | view | shown only if the name occurs in the source text (DEC-F020-08); never reveals a hidden match | restricted | none | T-CHK-01 |
| AI Suggestion log rows | no reading surface (F-034 later); store reads as the user | read; write by `ai-suggestion-log-writer` only (RS-24a) | child-of target: owner-only while on the capture item; then the record's rules | as the target | `sentiment` value opinion, secured, reads logged | T-LOG-02, T-LOG-06, T-LOG-07 |
| AI query entry | F-006 / F-008 controlled views | read by reviewers | security class; no text | — | — | T-LOG-08 |
| `finishCaptureFollowUps` reply | owner | run own follow-ups | own items only | counts only, no record content | none | T-LOG-04 |
| Sentiment mode change | hub administrator | change setting | configuration only | general | — | T-SEN-04, T-SEN-05 |

**Ring-fencing test pack and canary sweep** (CR-F020-06): `tests/security/ring-fencing-surfaces.ts` gains `builtBy: "F-020"` and the surfaces "AI proposal", "AI Suggestion log" and "draft commitments"; the probe's door registry gains the proposal door. The canary sweep runs over them (T-RFP-01, T-CAN-01).

## 2. Leak checks

| Check | Result | Evidence |
|---|---|---|
| Counts, totals and "n more" hints do not reveal hidden records | Designed: `values` and `notKnownNames` list only what passed checks; `rowCount` is not returned | `ai-capture-bff.openapi.yaml`; T-CHK-01 |
| Error messages do not confirm a hidden record exists | Designed: another user's item is 404 with one body; a hidden and a missing person are dropped alike | T-PRP-06, T-CHK-01 |
| Search suggestions and recent items respect access | Not applicable: no search added | — |
| AI answers cite only records the user may open (FS-ACC-06) | Designed: every value checked as the user before showing; no row for a dropped value (DEC-F020-09) | T-CHK-01, T-RFP-01 |
| Administrators and support staff gain no standing access (NFR-RF-03) | Designed: rows owner-only; the log writer reads no business record; administrators change modes only | T-LOG-06, T-LEAK-01 |
| Access log and "who saw what" report cover the new records (NFR-RF-05) | Partly: restricted or ring-fenced reads and sentiment reads are logged; a log reading surface is F-034 | T-LOG-02, T-LOG-08 |

## 3. Where the data goes

| Component | Catalogue or radar entry | Data classes | Processing location | In Australia? |
|---|---|---|---|---|
| BFF capture AI module, CON-11 connector | radar backend runtime | source content in transit (up to restricted), proposed values, ids | Workstation / CI now; UST Azure Australian region when hosted (F-011) | Yes |
| SYS-009 Copilot Studio agent and models (sandbox) | catalogue `residency: "<confirm in-region processing per feature (NFR-AI-01)>"` | general, general-personal, sensitive, restricted out; opinion (sentiment) in | **Not recorded** (OI-04) | Unknown: CON-11 refuses sandbox and live until recorded Australia |
| Assistant mock | radar: mock services | synthetic | Loopback, port 3447 | Yes (no hub data) |
| Outlook mail and calendar reads (CON-02, CON-03) | catalogue `<confirm tenant location; must be Australia>` | general, general-personal, sensitive | as F-017 | Per F-017 (placeholder) |
| AI Suggestion log, capture item, field modes, commitments | SYS-006 Dataverse, Australia geography | general to opinion, restricted | Australia | Yes |
| AI query entry | F-006, F-008 (SYS-011) | security | as those features | Yes |
| Pack generator, seeds, answer key, scoring run | F-003 | synthetic | Repository / workstation | Yes |
| Build-time content writer (coding agent) | WVR-002 | synthetic content only | Outside Australia, outside the hub boundary | No; covered by WVR-002, no hub data |

## 4. Findings

| ID | Severity | Finding | Requirement ID | Evidence |
|---|---|---|---|---|
| RR-01 | High (blocks sandbox) | SYS-009's processing location is a catalogue placeholder; a person must record it as Australia, and cross-region movement off, before any sandbox use | NFR-AI-01; OI-04 | catalogue 2.7.0; F-019 sandbox conditions; T-MODE-01 |
| RR-02 | Medium | Simulated results are early warning only: the mock applies a copy of the access rules. Real evidence comes from the sandbox suite (F-036) | NFR-INT-11; P18 | T-SBX-01 |
| RR-03 | Medium | Inbound sentiment (`opinion`) from SYS-009, whose catalogue `data_classes` list no opinion | DEC-F020-16 | `assistant-capture-proposal.schema.json` |
| RR-04 | Medium | RS-24 (owner-only rows, writer-only writes, one outcome update, target only from the same confirm) needs a server-side control in the real Dataverse; T-SBX-03 is a precondition before the first sandbox use | FR-017; DEC-F020-02 | T-SBX-03 (by a person) |
| RR-05 | Low | After confirm, an edited row's original AI value follows its record's access (PA-01 in `privacy-assessment.md`) | FR-012, FR-015 | data-model §3 |

## 5. Decision (compliance owner only)

- Ring-fencing rules version used:
- Obligations considered (REG IDs): candidates `REG-001` (ring-fencing), `REG-002` (Australia only)
- Conditions:
- Decision: Accepted / Accepted with conditions / Not accepted
- Name and date:

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `specs/020-ai-capture-inbound/data-model.md` | plan stage | `60691f9fe46f` |
| `specs/020-ai-capture-inbound/plan.md` | plan stage | `4fe69e1a9188` |
