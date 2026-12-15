# ADR-F018-01: Capture doors in the backend-for-frontend; capture records owner-only in F-006 and the store

**Status**: Proposed (G3). **Owner**: architect; security lead for the access-rule part (OI-10). **Date**: 2026-12-08.
**Feature**: F-018.

## Context

FR-041 makes capture items and four other per-user records readable and changeable only by their user, with a scope
and sensitivity set at creation, and forbids reading wider and filtering afterwards. FR-019 limits what a capture item
may hold. D12 and P20 keep records in Dataverse; NFR-MNT-02 keeps custom code in the web app, the backend-for-frontend
and connectors. F-016 solved a similar rule for drafts with one F-006 rule and a records-mock copy (RS-20).

## Decision

1. Capture's HTTP doors (`contracts/capture-bff.openapi.yaml`, 16 operations) live in `services/bff`, over F-006's
   decision and CON-08 as the signed-in user, following F-013's and F-014's door conventions.
2. Four new tables, three capture-item columns, one interaction column and one relationship (CR-F018-01), each
   classified in `data-model.md` before use (DC-02).
3. One owner-only rule for the five capture tables, in F-006 (CR-F018-02 part A) and copied in the records mock as
   RS-21 (CR-F018-01 part E): only the hub user in the row's `user` column reads, lists, counts, creates, changes or
   archives it; every other user, every role and the service identity get the answer for a missing row; the tables
   are left out of RS-17's count. It only narrows access.
4. Every capture read asks with `user eq <me>`; nothing reads wider and filters.
5. Scope and sensitivity of every capture record come from one function, `captureAccessOf` (data-model §8), except
   opt-in rows, which are `hub-wide` and `general` so that their owner can always read the newest one (data-model §3;
   DEC-F018-27, security lead).
6. In Dataverse the five tables are user-owned, with privileges at User depth only (data-model §8; with OI-10).

## Options considered

| Option | Pros | Cons |
|---|---|---|
| **A. BFF doors + F-006 rule + RS-21 (chosen)** | One rule for every surface (P7); same pattern as drafts; no new service | Changes two merged features (CR-F018-01, -02) |
| B. Owner check in capture's doors only | Smallest change | Search, reports and generic record doors could show items (P7 breach) |
| C. A capture microservice with its own store | Isolation | A store beside Dataverse (P20 breach); new deployable (P3) |

## Consequences

- The security lead approves the rule change (OI-10) at G3.
- The ring-fencing test pack, the access probe and the canary sweep gain the capture surfaces (FR-028).
- A leaver's items stay unseen by everyone; their fate is F-009's leaver process (A-07).
