# Privacy and automated-decision assessment (D12): F-022

**Status**: Draft. The compliance owner decides (GTE-PRV-01). This document decides nothing.

## Why it is triggered
Spec governance flag "Scores, ranks, profiles or records opinion about a person": **Yes, to confirm**. F-022 adds no
score, rank or opinion field. But (1) the state of play is free text shown on a named person's record page (FR-006),
and (2) an issue of type "sensitivity" may concern a person.

## What is held about people

| Data | About | Class | Purpose | Shown to |
|---|---|---|---|---|
| Link person → issue or position with one role | invented stakeholders (synthetic) | general | Who is involved and in what role (FS-POS-02, FS-POS-08) | users who may open both records |
| State of play | may mention people | sensitive | Where an issue stands | users who may open the issue; **not masked** (F-006 masks only the fields in `access.hiddenFields`) |
| Issue description | may mention people | sensitive | Background to an issue | users who may open the issue; masked for users without the column profile (`access.hiddenFields` names it) |
| Position wording | no | sensitive | The message | users who may open the position; an open version only its audience; not masked |
| Interaction linked to an issue | the meeting's people | general | What was discussed where | users who may open both |
| Return reason record | may mention people | sensitive | Audit of a return (FR-038) | no signed-in user until DEC-F022-12 is decided |
| Authors, audience, submitted / approved / returned / discarded / retired by | hub users (staff) | general-personal | Separation of duties and audit (BRU-05, FS-ACC-08) | page viewers for approved versions; audience only for open ones |
| Return comment | may mention people | sensitive (proposed) | Why a version was returned | owner and authors only; protected by the draft audience and the doors, not by masking |

## Automated decisions
None. No AI writes, scores or approves anything; a person approves every version (baseline decision 1). The
"current approved version" rule decides which wording the assistant (F-028) and briefs (F-030) may quote; it is a
source rule, not a decision about a person.

## Assessment against the standard
- **Work details only (DC-06)**: no personal opinion field; the UI gives no "notes about the person" box.
- **Classification from creation (DC-01)**: every issue, position and version carries scope and sensitivity.
- **Access (FS-ACC-03, -04)**: the state of play appears on a person's page only for users who may open the issue.
- **Retention**: as F-005 and F-008 (seven years for audit). Two new tables in the same store (ADR-F022-06); return
  reason records are kept as audit records.

## Questions for the compliance owner

| # | Question | Default applied (pending review) |
|---|---|---|
| PA-1 | Does free-text state of play on a person's page amount to recording opinion about that person (REG-003)? If so, should it be added to `access.hiddenFields`? | **Not decided** (plan gate feedback 1). Interim: treated as `sensitive`; shown only where the viewer may open the issue; not masked |
| PA-2 | Is REG-004 applicable (To confirm in the overlay)? | Not decided here |
| PA-3 | Confirm `returnComment` as `sensitive` and `authors` / `audience` as `general-personal` (DC-02) | Applied as proposed; default accepted at the plan gate (DEC-F022-07) |
| PA-4 | Who may read return reason records for audit? | No signed-in user (DEC-F022-12) |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `specs/022-issues-positions-and-message/spec.md` | G2-approved | `a09a91dedfbf` |
