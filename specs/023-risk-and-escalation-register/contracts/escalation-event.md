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

## What F-032 must do (named for its plan; F-023 does not build it)

- Read rows under its own listed identity and design, never as a user's kept reply.
- **Re-decide each recipient against the risk at delivery time** (the risk's current scope and sensitivity): a recipient
  who may no longer open the risk gets nothing (spec edge case "sensitivity raised while escalated").
- **Check the event against the risk before sending**: the risk is escalated now at the event's `level`, and its
  `escalatedBy` and `escalatedOn` equal `flaggedBy` and `flaggedOn`. A row that does not match is not sent and is
  reported. A user whose store role may create rows could write one outside the doors (threat T-22).
- Not allow risk escalation to be muted (FS 6.17) and meet the 5-minute target (FS-NOT-04).
- Add its own delivery-state storage by its own change request; this table has no delivery column.

## Sources used

As `plan.md` "Sources used".
