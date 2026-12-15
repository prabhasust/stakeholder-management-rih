# Mock specification (D15) — feeds mock (SYS-013)

**Folder**: `mocks/sys-013-public-feeds/` (test code only; never deployed, NFR-INT-10). **Mock version**: 1.0.0. **Copies**: SIM v1.5 §5.4, because no real public source is approved (SIM Q7); reviewed when one is (SIM-MCK-17). **Contract**: `contracts/public-feeds-mock.openapi.yaml`. **Listener**: its own, plain HTTP on 127.0.0.1, port 3448 (setting `PUBLIC_FEEDS_MOCK_PORT`; 0 in tests) (ADR-F037-01). **Status**: Proposal for G3.

Files: `server.ts` (`createPublicFeedsMock`: listener, token check, request log, status view), `routes.ts`, `state.ts`, `faults.ts`, `feeds-engine-intake.ts`, `description.ts`.

## Token check (SIM-MCK-04, SIM-MCK-16)

The mock finds the run with F-002's `MockRunManager.findRunByCredential`, as the records mock does (**Observed**, `mocks/record-store/server.ts`). It accepts only a credential **issued on** a run (`issueCredential` or `issueFixedPersonaCredential`) whose seed is `sys-013`, and passes the persona to the handler. A run's own control credential is for mock-control only and is not accepted here.

| Token | Reply |
|---|---|
| none, unknown, expired, or of a run of another seed | 401 |
| of a `sys-013` run, persona not allowed this operation | 403, no item |

The shared router of `mock-control-server.ts` is not changed, so F-008's mocks are untouched.

## State per run

Built from seed `sys-013` by the state factory the mock registers on the run manager, so the start command's run and each scenario engine run get their own copy (F-043 FR-015: nothing is shared across runs). Rebuilt from the seed on reset (SIM-MCK-06). Holds the directory changes, policy items and consultations with re-based times (SYN-SEED-03), the items held back for the engine (`servedFrom: engine`), the feed mode (`normal` at start) and the request log. A seed of another pack version is refused at run creation (F-002 seed loader, SYN-SEED-04; T-SEED-02).

"Simulated now" is the run's simulated clock when set, otherwise the run's own time.

## Business rules it applies

| Rule | Behaviour | Source |
|---|---|---|
| PF-01 | Only `MOCK-FEEDS-SERVICE-PERSONA` reads; any other persona of a `sys-013` run gets 403 and no item; any other token gets 401 | FR-023, SIM-MCK-04, SIM-MCK-16 |
| PF-02 | People read: served changes of `org` with `changedAt >= changedSince` and `changedAt <=` simulated now, sorted by time then `itemId`, at most `limit`, with `hasMore` | SIM 5.4, ADR-F037-03 |
| PF-03 | Policy read: served policy items and consultations (as `itemKind: consultation`, same `itemId`) with `publishedAt >= since` and `<=` now | SIM 5.4, A-07 |
| PF-04 | Consultations read: `status=open` only; open means `opensAt` <= now < `closesAt` | SIM 5.4, edge case |
| PF-05 | `changedSince` or `since` after the simulated now → 400 | edge case |
| PF-06 | An unknown `org` → 200 with no items | edge case |
| PF-07 | Feed mode `person_not_in_hub` or `contradicts_confirmed_record` adds its one seeded change to the people read while on; `normal` adds neither | SIM 5.4 fault modes, DEC-F037-05 |
| PF-08 | `PUT /directory/feed-mode` and `GET /status` only with a `MOCK-TEST-PERSONA` token of the run; never faulted | DEC-F037-05 |
| PF-09 | Text is returned as stored; the mock never interprets item text | A1 rule 6, edge case |
| PF-10 | A missing or non-UUID-v4 `x-request-id`, or an undeclared query parameter or body field → 400 (after it is logged) | contract |

The fault fixtures are never served as items.

## Fault modes (implemented by this mock, SIM-MCK-05)

The shared helper `applyMockFaultToResponse` is **not** used: its `Retry-After: 30`, 502 and doubled body do not match this contract. `faults.ts` reads the run's fault mode and does this, on the three reads only:

| Mode | Reply |
|---|---|
| `down` | 503 Problem |
| `slow` | the normal reply after 10,000 ms (a test may shorten it with the `slowDelayMilliseconds` option) |
| `throttled` | 429 Problem, `Retry-After: 2` (a test may set another value with `retryAfterSeconds`) |
| `bad_data` | 200; the body is valid JSON; the `payload` string of `FAULT-SYS-013-MALFORMED` is one element of `items`, at index 1, or last when there is at most one item. The payload itself is unfinished JSON text, carried as a string, so the reply still parses and that element fails the item schema |
| `duplicate` | 200; the item the fixture names is sent twice: `FAULT-SYS-013-DUPLICATE.duplicateOf` (`PACK-ITEM-710001`) on the people read, `duplicateOfPolicy` (`PACK-ITEM-730001`) on the other two. A reply that does not hold the named item is unchanged |

## Scenario engine intake (F-043 Q2)

Registered on the environment's intake registry for `SYS-013`. The engine posts events to a run it made itself, so the change lands in that run only. So that CON-15 can read it, the engine gives the connector's service identity a credential on that run (ADR-F037-05).

### People the intake accepts (explicit mapping)

| Simulation cast person | Directory entry in seed `sys-013` |
|---|---|
| `official.004@gov-sim.example` (`PERSON-004`) | `personId` `PERSON-004`; name from the screened simulation cast; same work email; its own `new_arrival` among the seeded changes |

No other person is accepted. A new row needs a change to this table.

### Rules

- `directory.change` (`role-change`, `move`, `departure`): the step's `person` must be in the mapping. When the step names an item, the item must be a `directory-change` item whose `workEmail` equals the mapped entry's, and whose `changeKind` matches the action. **When the step's person and the item's person differ, the step is refused**; no rule picks one. The change is added at the step's simulated time with the item's content and `itemId`.
- A `departure` with no item copies the person's latest entry, empties the position title, sets the change kind to `departure` and takes the next `itemId` from `PACK-ITEM-790001` (a range only this uses; the counter belongs to the run, so a reset starts again at 790001). A person with no entry in the feed is refused. The engine's run log shows no item for such a step, because the step names none.
- `policy.publish`: adds the step's `policy-item` or `consultation` at the step's time, with `closes_at` as `closesAt` when given. A re-published consultation keeps its `itemId` and takes the new `closesAt`.
- A refused event (unknown person, wrong kind, mismatch) is 422 `event_refused` with a short reason; nothing is half-applied. The reasons as built: `person-not-mapped`, `person-mismatch`, `change-kind-mismatch`, `item-not-in-seed`, `item-is-not-a-directory-change`, `item-is-not-policy-or-consultation`, `item-already-served`, `item-already-published`, `item-missing`, `no-entry-to-copy`, `closes-at-invalid`. A run whose mock is not running (no state) fails the intake with 500, which the engine reports as `target-error`; a `down` fault does not stop the intake.
- A consultation already served keeps its `itemId` and takes the new `closes_at` on a second `policy.publish`; a published policy item published a second time is refused.
- Each engine event, accepted or refused, is one entry of the mock's log: path `intake:<event type>`, the names of the event's top-level fields, persona, status 202 or 422, origin `scenario_engine`.

Samples name `PACK-ITEM-718001` (role change), `PACK-ITEM-718002` (move) and `PACK-ITEM-730003` (consultation), all `servedFrom: engine`. These are F-037 pack items in the `PACK-ITEM-7nnnnn` range (data-model §2), so the engine's merged scenario schema, event contract, receipt and run log accept them with no change (plan feedback 2, B5). The kind of an item is read from the run's seed by its `itemId`, never from the identifier a caller sends: an identifier the seed does not hold as the expected kind (the cast's placeholder `PACK-ITEM-020` included) is refused with 422 `event_refused`.

## What it leaves out

Search, filters other than those of SIM 5.4, paper file bodies (only the reference), and any write interface.

## Request log and status view (this mock's own; SIM-MCK-10, -12, -15)

F-002's log keeps no persona, path or reply status and only 100 entries (**Observed**, `mocks/shared/request-log.ts`), so this mock keeps its own, as the privileged access mock keeps `received-fields`. F-002 is not changed.

- One entry per request received, including refused and faulted ones, and one per engine event: sequence, request identifier, method, path, **every** query parameter name, header name and top-level body field name (declared or not), persona, reply status, origin. Names only, never a value.
- Per run, with no entry limit; cleared on reset. A request no run can be found for goes to a separate list for the mock.
- `GET /status` (contract) returns seed, pack version, counts, fault mode, feed mode and the log. Tests may also read it in process.

## Sources used

See `plan.md` "Sources used".
