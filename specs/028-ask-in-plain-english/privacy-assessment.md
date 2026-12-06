# Privacy and automated-decision assessment (D12): Ask in Plain English (F-028)

**Needs input.** Sections 1 to 6 drafted by the plan agent from the spec and plan. Sections 7 and 8 are the compliance owner's. Fields are described; no real person is named. Builds on F-019's assessment (`specs/019-assistant-connector-and-ai/privacy-assessment.md`).

## 1. Feature and purpose

- **Feature and requirement IDs:** F-028; FR-001 to FR-028; FS-ASK-01 to FS-ASK-07, FS-ACC-05; NFR-AI-01, NFR-AI-04, NFR-AI-13; BI-16.
- **Why information about people is needed:** users ask about their dealings with government stakeholders (meetings, attendees, the government role held at each). Answers name stakeholders and staff as the records do. The assistant must decline opinions about people (FS-ASK-07).

## 2. Information about people

| Field | About whom | Data class | Work-related only? | Source |
|---|---|---|---|---|
| Question text (typed) | may name stakeholders or staff | up to `restricted` (F-019 A-05) | Yes, by purpose; free text may hold anything the user types | FR-003; never kept by the hub |
| Answer text and source titles | stakeholders, staff | highest class of the sources, at most `restricted`; never `opinion` | Yes | F-019 FR-003, FR-005 |
| AI query entry (incl. `declined`) | the asking user | `security` | Yes | FR-015; F-019 FR-007 |
| Platform transcript (sandbox and live) | question and answer text | up to `restricted` | Yes | FR-022, Q3 |
| Synthetic prompts and answers | invented people only | synthetic | n/a | FR-024 to FR-026 |

No field is in the prohibited class (FS-DM-07): ☑ (no customer, health, life-support, government or financial identifier; no opinion field is given to or returned by the assistant).

## 3. Who sees it, and where

| Field | Screens | Search | Reports | Exports | Notifications | AI answers | Logged? |
|---|---|---|---|---|---|---|---|
| Question text | the asker's pane only, until the pane is closed, the user signs out or the page is reloaded (DEC-F028-05) | No | No | No | No | sent to the assistant as the user | Never (no text in any log) |
| Answer text, sources | the asker's pane only | No | No | No | No | is the AI answer | Source ids only, not for `declined` |
| AI query entry | F-006 and F-008 log views (compliance reviewer, security) | No | Access reports | Access-log export (F-006 rules) | No alert for a declined entry: F-008's `repeated_denials` counts only `access.denied` events (checked, `contracts/declined-and-seed-changes.md` §6) | No | Is the log |
| Transcript (raw text, including withheld and declined replies) | Copilot Studio, SRIH Compliance Reviewer only (Q3); **interim: the reader also needs the scope and clearance of the record the text is about** until the compliance owner decides **[Confirm]** (DEC-F028-13) | No | No | No | No | No | Each read logged (Q3) |

## 4. Where it goes

| Store, log, service, connector target or model | Processing location | Retention |
|---|---|---|
| Browser memory (pane) | the user's device | until reload, sign-out or close |
| BFF, CON-11 (in transit) | workstation or CI now; UST Azure Australian region when hosted (F-011) | none |
| Assistant mock (simulated) | loopback | none (keeps no text, F-019 AST-07) |
| SYS-009 Copilot Studio (sandbox, a person) | **not recorded** (F-019 OI-02); sandbox refused until Australia | transcripts 90 days (Q3) **[Confirm]** |
| Access log, security outbox, SYS-011 | as F-006 and F-008 | seven years (NFR-AI-13); **not enforced by any merged feature today**; proposed carrier **F-036 (audit)**, owned by the security lead; **not claimed satisfied** until then (DEC-F028-07) |

## 5. Automated-decision relevance

Does the feature score, rank, profile, classify or suggest something about a person? ☐ Yes ☑ No — it **refuses** to. The assistant summarises what records state, with sources, and declines any opinion, rating, ranking, prediction or sentiment about a person (FS-ASK-07, FR-015). Nothing from an answer is saved, sent or acted on (FR-007, FS-ASK-06). A person reads every answer; no decision about a person is made by the hub. REG-004 (automated decision-making transparency) stays a candidate for the compliance owner to rule out or apply.

## 6. Individual rights and notice

- Opt-in and opt-out: not applicable (no mailbox or calendar is read).
- User notice updated (NFR-PRV-06): ☐ — **Proposal**: the privacy notice gains one line that the Ask pane sends questions to the hub's assistant as the user, keeps nothing in the hub, and that the platform keeps the text for 90 days for compliance review. Owner: compliance owner, before G7.
- Find, correct and export (NFR-PRV-05): no new hub record about a person. Platform transcripts are within the client's environment; the procedure for them is the compliance owner's (OI-10).

## 7. Open questions for the compliance owner

| Question | Owner | Answer | Date |
|---|---|---|---|
| Q3 interim: is 90 days in the platform with a single reader role and logged reads right, and can the platform do it? | Compliance owner | | |
| Does REG-003 or REG-004 apply to the Ask pane? | Compliance owner | | |
| Does REG-006 apply to the seven-year declined entry and the 90-day transcript (OI-10)? | Compliance owner | | |
| The privacy-notice line in §6 | Compliance owner | | |
| O8: unverified records left out of answers (FR-013) or labelled instead (OI-06, with the client) | Product owner with the client | | |

## 8. Decision (compliance owner only)

- Obligations that apply (REG IDs):
- Conditions:
- Decision: Approved / Approved with conditions / Not approved
- Name and date:

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/028-ask-in-plain-english/spec.md` | G2-approved | `bd225cda44ea` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/baseline/nfr-spec.md` (NFR-AI-13, NFR-PRV) | v1.5 | `aa7beebf95af` |
