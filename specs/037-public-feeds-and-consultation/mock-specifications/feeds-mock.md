# Mock specification (D15) — feeds mock (SYS-013)

**Folder**: `mocks/sys-013-public-feeds/` (test code only; never deployed, NFR-INT-10). **Mock version**: 1.0.0. **Copies**: SIM v1.5 §5.4, because no real public source is approved (SIM Q7); reviewed when one is (SIM-MCK-17). **Contract**: `contracts/public-feeds-mock.openapi.yaml`. **Mounted**: mock-control router prefixes `/directory` and `/policy` (ADR-F037-01). **Status**: Proposal for G3.

Files: `index.ts` (`mountPublicFeedsMock`), `routes.ts`, `state.ts`, `feeds-engine-intake.ts`, `description.ts`.

## State per run

Built from seed `sys-013` when the run's state is first needed; rebuilt from the seed after a reset (SIM-MCK-06). Holds the directory changes, policy items and consultations with re-based times (SYN-SEED-03), the feed mode (`normal` at start), and the items played by the engine. Refuses a seed of another pack version at run creation (F-002 seed loader, SYN-SEED-04; T-SEED-02).

## Business rules it applies

| Rule | Behaviour | Source |
|---|---|---|
| PF-01 | Only `MOCK-FEEDS-SERVICE-PERSONA` reads; any other persona of the run gets 403 and no item; a token not of this run gets 401 | FR-023, SIM-MCK-04, SIM-MCK-16 |
| PF-02 | People read: changes of `org` with `changedAt >= changedSince` and `changedAt <=` simulated now, sorted by time then `itemId`, at most `limit`, with `hasMore` | SIM 5.4, ADR-F037-03 |
| PF-03 | Policy read: policy items and consultations (as `itemKind: consultation`, same `itemId`) with `publishedAt >= since` and `<=` now | SIM 5.4, A-07 |
| PF-04 | Consultations read: `status=open` only; open means `closesAt` > now | SIM 5.4, edge case |
| PF-05 | `changedSince` or `since` after the simulated now → 400 | edge case |
| PF-06 | An unknown `org` → 200 with no items | edge case |
| PF-07 | Feed mode `person_not_in_hub` or `contradicts_confirmed_record` adds its one seeded change to the people read while on; `normal` adds neither | SIM 5.4 fault modes, DEC-F037-05 |
| PF-08 | `PUT /directory/feed-mode` only with a `MOCK-TEST-PERSONA` token of this run; never faulted | DEC-F037-05 |
| PF-09 | Text is returned as stored; the mock never interprets item text | A1 rule 6, edge case |

## Fault modes (F-002, SIM-MCK-05)

`down` 503; `slow` 10,000 ms delay; `throttled` 429 with `Retry-After: 2`; `bad_data` the `FAULT-SYS-013-MALFORMED` payload placed among good items; `duplicate` one item repeated in the same reply (`FAULT-SYS-013-DUPLICATE`). Faults act on the three reads, not on the feed-mode control.

## Scenario engine intake (F-043 Q2)

Registered on `manager.intakeRegistry` for `SYS-013`:

- `directory.change` (`role-change`, `move`, `departure`): adds a change for the step's `person` at the step's simulated time, with the step's item content (a `directory-change` pack item's `realInterfaceForm`). A departure without an item empties the position title. The change is visible from its time onward (PF-02).
- `policy.publish`: adds the step's item (a `policy-item` or `consultation`) at the step's time, with `closes_at` as `closesAt` when given. A re-published consultation keeps its `itemId` and takes the new `closesAt`.
- An event whose item is not of the right kind, or for an unknown person, is refused (422 `event_refused`); nothing is half-applied (edge case).

## What it leaves out

Search, filters other than those of SIM 5.4, paper file bodies (only the reference), and any write interface.

## Status view and request log

F-002's status view shows the run's seed, counts, fault mode, feed mode and the requests received. The request log holds every request with its `x-request-id`, persona, path, query field names and values (all `public`), and the reply status (SIM-MCK-12, SIM-MCK-15). A test reads it to show that no non-`public` field arrived (T-DCF-01).

## Sources used

See `plan.md` "Sources used".
