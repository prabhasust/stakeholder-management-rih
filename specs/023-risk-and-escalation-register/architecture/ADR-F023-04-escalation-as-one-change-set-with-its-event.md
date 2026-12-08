# ADR-F023-04 — Escalation as one change set with its event

**Status**: Proposed (G3). **Owner**: architect; security lead consulted. **Source**: FR-005, FR-010, FR-013, FR-014;
Story 3 sc. 4, 8, 10; Q1, Q2; research R-06, R-12.

## Context
Exactly one escalation event must exist per escalation, "at the same moment", with two saves at once or a retry; the
event names only contacts who may open the risk and holds no description or actions. No business event table exists;
the only outbox is class `security` (**Observed**).

## Decision
- New table `srih_escalationevent` (canonical `escalation-event`), scope rule `child-of` the risk, create and read only
  (RS-21), fields in `contracts/escalation-event.md`. CR-F023-01 part C.
- `escalateRisk` writes one CON-08 `applyChangeSet` (F-014 CR-F014-01 part A; 2 to 10 writes, all or none): update the
  risk (`escalated`, `escalatedTo`, `escalatedBy`, `escalatedOn`) with `If-Match`; create the `risk-escalation` `set`
  row; create the `escalation-event` row. Its id is UUID v5 of (risk id, risk version read) made in
  `risks/escalation-ids.ts`; the connector creates with `If-None-Match: *`, so a repeat can never write a second event.
- Recipients: the level's contacts (setting `risks.escalationContacts.<level>`, read at each escalation) for whom
  F-014's `accessOfNamedUser` + `mayOpen` allows the risk; others counted in `notNotifiedCount`, never named.
- Clear: `applyChangeSet` of the risk update and the `clear` row; no event.
- A same-level choice writes nothing and answers `changed: false`.
- F-006 decides first and on every repeat; the kept reply rule of P7 applies (`createIdempotentReplies`).

## Consequences
No flag without its event and no event without its flag (E-2). F-032 re-decides recipients at delivery
(`contracts/escalation-event.md`). The event is a business record written as the user (P6).

## Alternatives
Security outbox (wrong class and owner); event computed by F-032 from the risk (FR-013 asks the event to name
recipients); separate writes (a crash could leave a flag without an event).
