# Privacy and automated-decision assessment — F-005 (D12)

**Status**: Needs input — drafted by the agent for the compliance owner, who decides (section 8). Triggered by the spec's governance flag "records opinion about a person; automated-decision relevant" (DC-09, `REG-004`).

## 1. Feature and purpose

F-005 defines where the hub keeps its records (Dataverse, SYS-006) and the connector and mock that reach them as the signed-in user. It adds the fields that hold information and opinion about people; it adds no screen, report, export or AI behaviour.

## 2. Information about people

| Field | About whom | Data class | Work-related only? | Source |
|---|---|---|---|---|
| Person: names, position title, branch, work email, work phone, organisation | Stakeholders and staff | general-personal | Yes; no personal contact details (FS-DM-07) | FS §5.2; DC |
| Person: type, status (Active, Moved, Left), steward, review date, source, verified | Stakeholders and staff | general-personal | Yes | FS §5.2; Proposal class |
| Interaction: notes, stakeholder views, sentiment | Stakeholders | opinion | Yes | DC |
| Assessment: status rating, sentiment, comment, power, proximity, interest, urgency, priority score | Stakeholders | opinion | Yes | DC; Proposal class |
| Link: person, role at the time | Stakeholders and staff | general | Yes | FS §5.2 |
| Responsible person, steward, assessed by, approver and other user fields | Staff | general-personal | Yes | **Decision** (compliance owner, 2026-12-01) |
| Relationship Assignment | Staff and stakeholders | general-personal | Yes | Proposal class |
| Change history | Staff (who changed what) | security | Yes | DC |
| Nine free-text fields (OI-02): interaction summary, decisions, outcomes; issue description; commitment description, closure note; risk actions; briefing pack body | May mention people | sensitive | Yes | **Decision** DEC-F005-03 (compliance owner, 2026-12-01; research R-11) |
| Capture item proposed summary and fields; migration row data | May mention people; unchecked | restricted | Yes | DEC-F005-03 |
| Knowledge session transcript link | A pointer | general | Yes | DEC-F005-03 |
| AI suggestion suggested value | May mention people | the class of the target field (fixed per target field; secured when `opinion`) | Yes | DEC-F005-03 |

No government or financial identifier, health record or personal contact detail is held (FR-023). The standard Contact table's platform columns of that kind are not mapped and the connector cannot read or write them (**Decision** DEC-F005-04, 2026-12-01); securing them in the real store belongs to the Dataverse solution feature (DEC-F005-02).

## 3. Who sees it, and where

| Field | Screens | Search | Reports | Exports | Notifications | AI answers | Logged? |
|---|---|---|---|---|---|---|---|
| Opinion fields | Not in F-005 | Only for users with the column profile | Not in F-005 | Not in F-005 | Not in F-005 | Not in F-005 | Change history (who, when) |
| Person fields | Not in F-005 | Name as display column, for users who may see the person | Not in F-005 | Not in F-005 | Not in F-005 | Not in F-005 | Change history |

Every surface added later must apply the same scope, sensitivity and column rules (P7). Restricted-read logging is F-006.

## 4. Where it goes

| Store, log, service, connector target or model | Processing location | Retention |
|---|---|---|
| Dataverse (SYS-006) | Australia geography | Per records policy; audit at least 7 years (NFR-DAT-02) |
| Connector diagnostics | Same process as the BFF (Australia) | No payload values; retention set by F-011 monitoring |
| Records mock (synthetic only) | Loopback | Run lifetime only |
| Seeds and answer key (synthetic only) | Repository | Repository history |

## 5. Automated-decision relevance

| Question | Answer |
|---|---|
| What is produced? | F-005 holds `risk.rating` and `assessment.priorityScore` as read-only calculated columns, but computes neither; no formula is designed here |
| What inputs are used? | Assessment ratings (power, proximity, interest, urgency), entered by a person |
| The logic, in plain words | Not defined in F-005; the feature that carries assessments defines and assesses it |
| Who enters or confirms the inputs? | A hub user, recorded as "assessed by" |
| Where does a person confirm before anything is saved or acted on? | Every value is entered by a person; F-005 has no AI or automatic write |
| What could happen to the person as a result? | A stakeholder could be prioritised or deprioritised for engagement; this becomes possible only when a later feature uses the score |
| How can the result be explained, challenged and corrected? | Change history shows who entered each value and when; correction and export for a person (NFR-PRV-05) has no carrying feature yet (DEC-F005-12, Q7) |

## 6. Individual rights and notice

The procedure to find, correct and export all records about a named person (NFR-PRV-05, DC-10) is not built here and has no carrying feature yet (Q7). F-005's contribution is that every table and every field class is listed (data-model.md), so that procedure can reach them.

## 7. Open questions for the compliance owner

| Question | Owner | Answer | Date |
|---|---|---|---|
| Classify the nine free-text fields (research R-11 gives a recommendation) — DEC-F005-03 | Compliance owner | Decided as R-11 recommends (plan gate feedback #1; the reviewer holds the compliance owner role under WVR-001) | 2026-12-01 |
| Secure the Contact table's prohibited-data platform columns as R-16 proposes — DEC-F005-04 | Compliance owner | Decided as R-16 recommends: not mapped, not readable or writable through the connector; securing them in the real store belongs to the Dataverse solution feature | 2026-12-01 |
| Confirm that every `opinion` field (not only the four named) is a secured column | Compliance owner | | |
| Confirm the Proposal classes in the spec's "Data and classification" table | Compliance owner | | |
| Which feature carries NFR-PRV-05 (Q7) — DEC-F005-12 | Product owner | Decided, option A: a later MVP feature, named at the next replanning (`review/replanning-items.md`) | 2026-12-01 |
| Does `REG-004` apply to the priority score, and from which feature? | Compliance owner | | |

## 8. Decision (compliance owner only)

_Not filled by the agent._

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `specs/005-record-store-connector-and/spec.md` | G2-approved, changed by plan gate feedback #1 | `00f0192541f6` |
