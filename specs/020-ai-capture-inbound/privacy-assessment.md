# Privacy and automated-decision assessment (D12): AI capture (inbound) (F-020)

**Ready for review (G3).** Drafted for the compliance owner, who decides (sections 7 and 8). Triggered by the spec's governance flags: AI suggestions about people and AI sentiment (opinion) about people, automated-decision relevant (DC-09). Names and limits are those of `data-model.md`. Describes fields only; all test data is synthetic.

## 1. Feature and purpose

- **Feature**: F-020, FR-001 to FR-039 (FS-AIC-01 to FS-AIC-05, FS-ROL-03).
- **Why information about people is needed**: the user saved an email or a meeting so that the hub can record who they dealt with, in what role, about what, and what was promised. The AI proposes those values from the item the user chose, so the user checks and corrects instead of typing. The capture item is the input the user chose to have structured (Q1, option A).

## 2. Information about people

| Field | About whom | Data class | Work-related only? | Source |
|---|---|---|---|---|
| Source content sent to SYS-009: subject, sender or organiser, recipients or attendees (name, address), times, body | stakeholders and staff named in the item | restricted (subject, body), general-personal (names, addresses), general (times) | Yes: work mail and meetings the user saved | Outlook, read live as the user (F-018) |
| Proposed people, organisations, roles (log rows) | stakeholders and staff | restricted on the capture item; general-personal once on a link | Yes | AI proposal, checked against the register (PC-01 to PC-03) |
| Proposed summary, topics, deadlines (log rows) | may name people | restricted on the capture item; sensitive or general once confirmed | Yes | AI proposal |
| Proposed sentiment (log row) | stakeholders, as a group in the interaction | **opinion**, column-secured | Yes; professional and factual (BRU-14 reminder) | AI proposal |
| Not-known names (`aiProposal`) | people named in the source who match no openable record | restricted | Yes | Names that occur in the source text (DEC-F020-08) |
| Log row `user`, AI query entry | the hub user | general-personal; security | Yes | Hub |
| Privacy sign-off signer (`srih_aifieldmode`) | the client's privacy signer | general-personal | Yes | Hub administrator |

Confirm none is in the prohibited class (FS-DM-07): ☑ (the pack's safety checks hold for new items, T-PACK-03).

## 3. Who sees it, and where

| Field | Screens | Search | Reports | Exports | Notifications | AI answers | Logged? |
|---|---|---|---|---|---|---|---|
| Unconfirmed proposal | its owner's review only | No | No | No | No | No (F-019 withholds unconfirmed capture items) | AI query entry per request |
| Sentiment proposal | owner's review, only with the column profile | No | No | No | No | No | every read of the row's value |
| Accepted or edited values | as their interaction, link or commitment (F-016, F-021) | as those | as those | as those | as those | as those | as those |
| Log rows | no reading surface (F-034 later) | No | No (F-034) | No | No | No | reads of sentiment values |

## 4. Where it goes

| Store, log, service, connector target or model | Processing location | Retention |
|---|---|---|
| SYS-009 Copilot Studio agent (sandbox only, by a person) | **not recorded** (OI-04); CON-11 refuses until recorded Australia | Platform retention is F-028's setting (NFR-AI-13); no hub copy |
| Assistant mock | loopback | per run |
| AI Suggestion log rows (`srih_aisuggestion`) | Dataverse, Australia | **Open (PA-02)**: kept; no deletion by anyone (FR-017); retention period not set by any approved source |
| Capture item `aiProposal` | Dataverse, Australia | emptied at confirm (phase 2) or dismissal |
| AI query entry | F-006 access log, F-008 / SYS-011 | as F-006 and F-008 |
| Answer key, seed, scoring report | repository | synthetic only |

**Data minimisation**:
- No attachment name or content is sent (P-12). No pasted note text is sent (Q2, option C).
- The body is plain text, cut at 32,000 characters as written (DEC-F020-05).
- Highlights are offsets into the original, never copied text.
- Nothing is kept beyond the stored proposal (FR-018).
- At dismissal, every row's value and sources are emptied and marked `rejected` (Q5).
- Sentiment is not even requested for a user without the column profile (P-10).

## 5. Automated-decision relevance

Does the feature score, rank, profile, classify or suggest something about a person? ☑ Yes ☐ No

| Question | Answer |
|---|---|
| What is produced? | Suggestions: which people and organisations an email or meeting involved, a role for each person, topics, a summary, deadlines (draft commitments with a proposed owner), and a sentiment (positive, neutral or negative) |
| What inputs are used? | The one item's subject, parties, times and body, read as the user. No hub record is sent |
| The logic, in plain words | A Copilot Studio agent reads the item and proposes values. The hub keeps only values that pass its checks as the user (PC-01 to PC-09) |
| Who enters or confirms the inputs? | The user chose to save the item. The user accepts, edits or rejects every value |
| Where does a person confirm before anything is saved or acted on? | On the review. "Confirm and save" is refused while any value is undecided (FR-011). Auto is never applied (FR-012) |
| What could happen to the person as a result? | A wrong role or sentiment could be recorded about a stakeholder if the user accepts it. A commitment could be recorded |
| How can it be explained, challenged and corrected? | Every value is marked "AI suggested", linked to the parts of the original it used (FR-007), and logged with its outcome (FR-015, FR-016). A confirmed value is corrected on its record like any other |

## 6. Individual rights and notice

- **Opt-in and opt-out**: a matched meeting is read only while its user is opted in; an opted-out user's matched items are never sent (P-07). Emails are sent only when the user opens an item they saved.
- **User notice updated (NFR-PRV-06, DC-11)**: ☐ **Not yet.** The notice must mention AI capture. It joins F-018's open collection-notice decision (DEC-F018-26). No text is built here (DEC-F020-18).
- **People outside the organisation** named in captured mail: their names and addresses go to SYS-009 for the item the user opened. Whether they need a collection notice is DEC-F018-26 (open, before G7).
- **Find, correct and export (NFR-PRV-05)**: ☐ Log rows are not yet covered by a find or export procedure; the reading surface comes with F-034 (FR-017).
- **Privacy review for sentiment (FS-AIC-05)**: sentiment is Off by default. In simulation the administrator may set Suggest and records the sign-off (signer, date, reference). Outside simulation, Suggest is refused in this build whatever is entered, until DEC-F020-16 is closed and a later feature defines the sign-off record (SM-01 to SM-04). The signed go-live checklist item is at F-036.

## 7. Open questions for the compliance owner

| ID | Question | Owner | Answer | Date |
|---|---|---|---|---|
| PA-01 | After confirm, an **edited** row keeps the AI's original value and targets the interaction, link or commitment. Viewers of that record could read it from the store (no screen shows it). Accept, or empty `suggestedValue` for edited rows at confirm? (Agent's proposal: accept; FS-AIC-03 asks for the suggested value to be logged.) | Compliance owner | | |
| PA-02 | How long are AI Suggestion log rows kept? No approved source sets it; NFR-AI-13's retention is for query logs. A row cannot be corrected once written, and no delete exists for anyone (RS-24c): this must be reconciled with PA-02 and NFR-PRV-05 before sandbox (OI-08) | Compliance owner; product owner | | |
| PA-03 | Do `REG-003` (privacy by design: sentiment, mailbox content to AI) and `REG-004` (automated-decision transparency) apply? | Compliance owner | | |
| PA-04 | Inbound sentiment (`opinion`) comes from SYS-009, whose catalogue `data_classes` list no opinion (DEC-F020-16) | Compliance owner; catalogue owner | | |
| PA-05 | The notice text for AI capture (DEC-F020-18, with DEC-F018-26) | Compliance owner | | |

## 8. Decision (compliance owner only)

- Obligations that apply (REG IDs):
- Conditions:
- Decision: Approved / Approved with conditions / Not approved
- Name and date:

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `14193be7f1d5` |
| `specs/020-ai-capture-inbound/data-model.md` | plan stage | `60691f9fe46f` |
| `specs/020-ai-capture-inbound/spec.md` | changed at plan | `2551466407ce` |
