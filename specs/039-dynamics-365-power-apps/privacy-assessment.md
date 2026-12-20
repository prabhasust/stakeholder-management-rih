# Privacy and automated-decision assessment (D12): F-039 Dynamics 365, Power Apps and Power Pages connectors

**Needs input.** Drafted by the planning agent on 2026-12-18 from `spec.md` (G2 `8e0acd978bf1`) and `plan.md`. Sections 1 to 6 are a draft. Sections 7 and 8 are for the compliance owner. The spec asks for this assessment because of REG-003 (privacy): the contacts' work details (CON-19) and the submitter names (CON-21). The spec's flag "scores, ranks, profiles or records opinion about a person" is **No**. This document describes fields, never real people. Every value in the pack is synthetic (FR-029).

## 1. Feature and purpose

- **Feature and requirement IDs**: F-039; FR-001 to FR-009, FR-013, FR-018, FR-028 to FR-032 (**Source** `spec.md`).
- **Why information about people is needed**: no functional requirement uses these backends yet (FS O20, SIM A12). The connectors exist so that one is ready when a requirement arrives (NFR-INT-07). The read operations return work details to the hub caller that asked for them. Nothing is stored (FR-018). The only thing the hub keeps is the list of handed-on submission identifiers, which holds no personal data (FR-008).

## 2. Information about people

| Field | About whom | Data class (spec "Data and classification") | Work-related only? | Source |
|---|---|---|---|---|
| Dynamics 365 contact: full name, position title, work email, work phone | Government stakeholders (people in the pack's cast) | `general-personal` | Yes. FR-003 limits the mapping to work details. Any other field is not in the mapping and is never passed on | CON-19, SYS-015 |
| Dynamics 365 account: organisation name and other organisation work details | Organisations, not people | `public`, `general` | n/a | CON-19 |
| Portal submission: submitter name | Invented members of the public, all from the pack's screened cast (FR-029) | `general-personal` | Name only; no contact detail is mapped | CON-21, SYS-019 |
| Portal submission: text, consultation reference | Not about a person. The text is procedural only (SYN-SAF-03, SYN-SAF-04) | `general` / `public` | n/a | CON-21 |
| Power App reply: fields of existing hub records | Stakeholders, as the web app already shows them | Existing classes, minus every `restricted` and `opinion` value (FR-006) | As the web app | CON-20, SYS-024 |
| Handed-on submission identifiers | No one | `general` | n/a | `portal-submission-read` |
| Mock request logs (identity of the seeded caller, fields received) | Seeded users (synthetic) | `security`, test only | n/a | Mocks |

Confirm none is in the prohibited class (FS-DM-07): ☑ **Inferred**. The mapping names no customer, premises, metering, health or life-support field, no government or financial identifier and no personal contact detail (`data-model.md` §3). A field outside the mapping is dropped (FR-003, test T-MAP-02). The compliance owner confirms this in section 8.

## 3. Who sees it, and where

| Field | Screens | Search | Reports | Exports | Notifications | AI answers | Logged? |
|---|---|---|---|---|---|---|---|
| Contact work details (CON-19) | None in F-039. The BFF read route returns them to the calling user only. While OI-01 is open, nothing is returned (enabling is refused) | No | No | No | No | No | Payload-free diagnostics only (counts, names of fields dropped, request id). No value is logged |
| Submitter name (CON-21) | None. Returned to the caller of the read: the background service or a test | No | No | No | No | No | As above |
| Power App reply (CON-20) | The Power App's own screen (outside the hub) | No | No | No | No | No | The BFF access log as for the web app (NFR-SEC-L01). While OI-01 is open, the reply holds no record content |

## 4. Where it goes

| Store, log, service, connector target or model | Processing location | Retention |
|---|---|---|
| SYS-015 Dynamics 365 (read only) | **Not recorded** (catalogue placeholder; OI-01 (b)). Enabling CON-19 is refused until it is recorded | Held in the client's Dynamics 365, not by the hub |
| SYS-019 Power Pages (read only) | **Not recorded** (catalogue placeholder; OI-01 (b)). Enabling CON-21 is refused | Held in the site, not by the hub |
| SYS-024 Power Apps (inbound caller) | Australia geography (catalogue) | The Power App's own handling is outside the hub |
| BFF and background service processes | Workstation or CI now; UST Azure Australian region when hosted (F-011) | In memory for the call only |
| Handed-on identifier store | In the background service process, in memory (DEC-F039-07) | Lost on restart in this build. A hosted store is decided before any hosted run |
| Mocks and seeds | Loopback on a workstation or CI runner; repository | Synthetic only; reset per run |

## 5. Automated-decision relevance

Does the feature score, rank, profile, classify or suggest something about a person? ☐ Yes ☑ No. **Inferred** from FR-001 to FR-009. The connectors read and return records unchanged. Nothing is ranked, scored or inferred. The out-of-date title is returned as Dynamics 365 holds it, and the hub's own person record is not changed (FR-018).

## 6. Individual rights and notice

- Opt-in and opt-out (mailbox or calendar read): not applicable. No mailbox or calendar is read.
- User notice updated (NFR-PRV-06): ☐ **Open**. When a functional requirement first uses these backends (FS O20), the notice should name Dynamics 365 and the portal as sources. Nothing reaches a hub screen in F-039.
- Find, correct and export procedure covers the new records (NFR-PRV-05): ☐ Not applicable in F-039. No new hub record holds personal information. The handed-on identifiers are not personal.

## 7. Open questions for the compliance owner

| Question | Owner | Answer | Date |
|---|---|---|---|
| PA-01: Approve the data classes for SYS-015, SYS-024 and SYS-019 (OI-01 (a)). The spec's P-01 proposes `public`, `general` and `general-personal` for SYS-015 and SYS-019, and the offered actions' classes minus `restricted` and `opinion` for SYS-024. The recommended option is B (simulated and sandbox only) | Architect and compliance owner | — | Before any sandbox use (DEC-F039-F042-FAIL-CLOSED) |
| PA-02: Record the processing location of SYS-015 and SYS-019 (OI-01 (b)) | Catalogue owner | — | As PA-01 |
| PA-03: Which of REG-001, REG-002, REG-003 and REG-009 apply to this feature | Compliance owner | — | Before G7 |
| PA-04: Is a portal submitter's name (a member of the public, not a government stakeholder) acceptable as `general-personal` work-related information under P8? If not, the CON-21 mapping drops the name and returns only the identifier, the text and the consultation reference | Compliance owner | — | Before OI-01 is recorded for SYS-019 |

## 8. Decision (compliance owner only)

- Obligations that apply (REG IDs):
- Conditions:
- Decision: Approved / Approved with conditions / Not approved
- Name and date:

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/039-dynamics-365-power-apps/spec.md` | G2 2026-12-05 | `8e0acd978bf1` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/templates/D12-privacy-and-adm-assessment.md` | 2.4.0 | template |
