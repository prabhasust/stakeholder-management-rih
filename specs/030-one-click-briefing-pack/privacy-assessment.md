# Privacy and automated-decision assessment (D12): One-click Briefing Pack (F-030)

**Ready for review (G3). Drafted by the agent; the compliance owner decides (§8).**

## 1. Feature and purpose

A person preparing to meet government stakeholders gets, in one action, a pack of what the hub already holds about a named person, organisation, issue or meeting. The AI writes a relationship summary and insights, and a person confirms each AI line. The pack can be downloaded once reviewed. Nothing is saved (spec FR-019). The purpose is the existing purpose of the hub's records: managing relationships with government stakeholders (BI-01).

## 2. Information about people

| Information | About | Class | New? |
|---|---|---|---|
| Names, positions, organisations, roles on links | government stakeholders | general-personal | Existing, re-presented |
| Interactions, commitments, risks, issues, positions | as linked | general to restricted | Existing, re-presented |
| Relationship status Cooling or At risk | a stakeholder | `opinion` | Existing; shown only to column-profile holders (A-07, confirmed) |
| AI summary and insight lines | a stakeholder | as the pack | **New content**, never stored by the hub |
| AI Suggestion log entries | the acting user (and the target record id) | general / general-personal | Existing table, new use |
| Invite subject, time, invitee work emails (after the switch is on) | invitees | general-personal | Existing (F-017), read only |
| Export events, access log | the acting user | security | Existing |

No new field about a person is added. Notes, sentiment, stakeholder views and relationship comment never appear (FR-015).

## 3. Who sees it, and where

The signed-in user only, on their own screen and in their own download. The same access rule as every screen applies (P7). Executives and Approvers see records-only packs. Administrator roles see nothing. The compliance reviewer sees log entries and events, not packs.

## 4. Where it goes

| To | What | Why |
|---|---|---|
| The user's browser memory | the pack | to read and review |
| The user's device (download) | Word or PDF after review | the meeting |
| SYS-009 assistant (sandbox and live only, after OI-03) | record **ids**, the filter and the request id | to write summaries; the agent reads records as the user |
| Dataverse `srih_aisuggestion` | references and actions, no text | FS-AIG-04 |
| Access log and SYS-011 | read and export entries | FS-ACC-08 |

Nothing is sent to anyone outside the hub (FR-025).

## 5. Automated-decision relevance

- The AI **suggests** lines; it decides nothing about a person. Every AI line is labelled and must be confirmed, edited or removed by a person before review and export (manifest decision 1).
- The relationship status is a person's earlier assessment (F-025), not computed here.
- No score, ranking or prediction is produced, and the instructions forbid them.
- **Candidate obligations for the compliance owner**: `REG-003` (privacy), `REG-004` (automated decision-making transparency: AI insights about people), `REG-006` (records kept and disposed: downloaded files and AI log entries; OI-06), `REG-007` (engagement records as evidence).

## 6. Individual rights and notice

No new collection from individuals. Packs re-present held records. A subject's access request is met from the underlying records and the AI Suggestion log (references only). The notice question for outside people in captured mail is F-018's (DEC-F018-26). The meeting flow reads only work emails, which are already held in the register.

## 7. Open questions for the compliance owner

1. Do REG-003, REG-004, REG-006 and REG-007 apply to briefing packs, the downloaded files and the AI log entries (OI-06)?
2. Is showing Cooling or At risk in a downloadable file acceptable for column-profile holders (A-07 is confirmed on screen and in their export; this confirms it for files leaving the hub)?
3. Is an AI insight about a named government person "profiling" under REG-004, given that it only restates records and a person confirms it?
4. Retention of the AI Suggestion log rows for briefings: the same rule as F-020's rows (seven years, NFR-AI-13; carrier F-036, DEC-F028-07)?

## 8. Decision (compliance owner only)

| Item | Decision | Date |
|---|---|---|
| Assessment accepted | — | — |
| REG rows applied | — | — |

## Sources used

See `plan.md` "Sources used".
