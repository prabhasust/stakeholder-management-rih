# Privacy and automated-decision assessment (D12): Role lens (F-015)

**Status**: draft by the plan author; **the compliance owner decides** (REG-003, REG-004 applicability). Triggered by the
spec's governance flags "Scores, ranks, profiles or records opinion about a person: Yes" and "Adds an AI behaviour: Yes".

## What personal information is involved

| Data | Class | New? | Purpose | Who sees it |
|---|---|---|---|---|
| The role a named person played on a record (link) | general (FS 5.2, F-005) | existing | narrow lists to records where someone held a role | only users who may open the link (RS-03) |
| Suggested person and role on a draft (`srih_aisuggestion`, `suggestedPerson`) | general-personal: an inference about a named person | existing table, new column and new use | let the draft's owner confirm, change or remove a role an AI proposed | the draft's owner, only if they may open the person (S1, S2, RS-31) |
| Outcome, who acted, when | general-personal (`user`) | existing fields, new use | accountability for AI output (FS-AIC-03, NFR-DAT-01) | readers of the entry under RS-31 |
| Lens choice | general (role ids) | new, browser session only | keep the filter while moving between pages | the signed-in user's own tab |

No opinion field is added or shown. No score, rank or sentiment. Nothing is sent outside the hub. No new identifier.

## Profiling and automated decision

- **Profiling (REG-004, To confirm)**: the lens groups records by the role a named person played. It shows nothing the
  user could not already open; it adds no data, score or inference. **Proposal**: not profiling in the sense of an
  automated evaluation; it is a filter over existing records. The compliance owner decides.
- **Automated decision**: none. No AI runs in this feature. A suggested role never becomes a link without a person's
  decision (FR-014, baseline decision 1: no auto mode); saving for another reason does not confirm it (FR-011).
- **Transparency**: the "AI suggested" mark with icon and words until the user acts (NFR-AI-06). Notice to the
  stakeholder that an AI suggested their role is F-020's (OI-F015-06).

## Minimisation and retention

- The lens choice holds only role ids, in session storage, cleared at sign-out.
- Suggestion entries are retained as F-005 sets for `srih_aisuggestion`; this feature adds no retention rule.

## Risks and controls

| Risk | Control | Test |
|---|---|---|
| A suggestion reveals a person to a user not cleared for them | S2 + RS-31 | TS-16 |
| A role is recorded as AI-confirmed when the person chose it | backend derives role source | TS-10 |
| A user reads role history across records they could not otherwise link | links read as the user only | TS-08, TS-18 |

## Open for the compliance owner

- REG-003 (data about people: role history) and REG-004 (AI suggestion about a person) applicability: **DEC-F015-05**,
  compliance owner, by G3.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `specs/015-role-lens/spec.md` | G2-approved | `f6ce17843085` |
