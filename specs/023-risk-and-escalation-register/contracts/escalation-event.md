# Contract — the escalation event (F-023 writes, F-032 reads)

**Status**: Proposal for G3. Source: FR-013, FR-014; FS-RSK-03, FS-NOT-04, FS 8.5 step 2 @ Functional Specification v1.5;
Q1 and Q2 (accepted); ADR-F023-04; `data-model.md` §1.4.

## What it is

One row of `srih_escalationevent` (canonical `escalation-event`) per escalation: written by F-023's `escalateRisk`
in the same change set that sets the flag or changes its level, as the signed-in user. It is the hand-off to F-032,
which delivers the notification in Teams and email (Q1). F-023 sends nothing.

## Fields (all F-023 writes; nothing else)

| Field | Type | Class | Meaning |
|---|---|---|---|
| `id` | uuid | general | UUID v5 of (risk id, risk version read); a repeat of the same save cannot write a second row |
| `risk` | uuid → `srih_risk` | general | the risk's reference |
| `riskTitle` | text ≤ 200 | general | title at the moment of escalation |
| `riskRating` | integer 1 to 25 | general | rating at that moment |
| `level` | `elt` \| `board` | general | |
| `flaggedBy` | uuid → hub user | general-personal | |
| `flaggedOn` | date-time | general | equals the risk's `escalatedOn` |
| `recipients` | JSON text, list of 0 to 50 hub user ids | general-personal | the contacts of the level who could open the risk at that moment |
| `notNotifiedCount` | integer 0 to 50 | general | contacts left out; never named |
| `scope`, `sensitivity` | common | general | the risk's, by RS-02 (`child-of`) |

Never: description, actions, category, likelihood, consequence, links, notes (FR-013; Story 3 sc. 5; SYS-003 class
`general`). The F-005 schema `escalation-event.schema.json` (CR-F023-01 part C) has `additionalProperties: false`, so
the store refuses any other column (RS-08).

## Guarantees F-023 gives

- E-1: exactly one row per successful set or level change; none for a same-level choice, a refusal, a conflict (412) or
  a clear.
- E-2: written in the same atomic change set as the risk's flag; there is never a flag without its event, or an event
  without its flag.
- E-3: rows are never changed or archived by anyone (RS-21; real store: create and read privileges only, OI-F023-02).
- E-4: no F-023 door returns event rows. The risk page shows the escalation history (`srih_riskescalation`), not the
  event. The escalating user sees only `notified` and `notNotifiedCount` in the `escalateRisk` reply.

## What F-032 does (replaces "What F-032 must do"; F-032 CR-F032-05, ADR-F032-04)

F-032 reads no row of this table, so the threat "a user whose store role may create rows writes one outside the doors"
(T-22) does not arise for it. Instead:

- `escalateWrites` (`services/bff/src/risks/escalation.ts`) adds one `notification` row for each recipient of the event
  to the same change set as the flag, the history line and the event. The rows hold ids only: the key
  `escalation:<escalationEventId>`, the kind `risk-escalated`, the risk and the recipient. Same-level re-flagging writes
  no event (E-1) and so no row.
- The in-hub list re-decides access at each read, and a later reclassification of the risk withdraws Teams (RS-48); both
  are F-032's own rules (`specs/032-notifications/plan.md`, ADR-F032-04).
- Risk escalation cannot be muted (FS 6.17) and meets the 5-minute target (FS-NOT-04); the delivery state is in F-032's
  own table, not here (this table has no delivery column).

## Sources used

As `plan.md` "Sources used".
