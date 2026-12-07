# CR-F016-09 — Record store: hidden-links question, topics with the list, caller-made create id

**Status**: Proposed. Built in simulated mode on the PR gate decision of 8 Dec 2026 (items 2, 4 and the store-call
item). The PR gate pass 2 left it Proposed: it needs an elevated read inside the store, which DLG-001 does not delegate.
The architect (F-005 owner) and security lead decide it (OI-F016-21). Decision record: ADR-F016-09.

**Change** (additive; nothing is removed or renamed). Contract:
`contracts/record-store-hidden-links.openapi.yaml`.

| For | Interface | Change |
|---|---|---|
| Decision 4 (FR-019, FR-021) | CON-08 `hasHiddenLinks(id)` | A bound function, as the signed-in user: yes or no, whether a link in use is hidden from the caller |
| Store calls (NFR-PERF-10) | CON-08 `ListQuery.expandTopics` | Interaction lists may bring each row's topics in the same call (`$expand`) |
| Decision 2 (FR-017) | CON-08 `createRecord(..., callerId?)` | The caller may give the new record's id, so a repeated create cannot make a second record |

**Access**: no new identity, permission or dependency. `hasHiddenLinks` tells a user who can already open the
interaction that someone on it is hidden from them. The refusal message the decision asks for tells the same; neither
names or counts anyone.

**Also changed, in F-006's code** (F-006 owner to agree, OI-F016-22):
- One read request of the interaction doors writes one access-log entry (FR-011). An entry holding records of more than
  one table names its table `several_tables`.
- "Who saw this record" (`listAccessLogEntries`, and the access report export) now finds entries by the record id alone.
  A record id is a uuid, so it belongs to one record.

**Real store** (OI-F016-21): the function needs a server-side rule that can see every link while answering only yes or
no. Until the decision, the connector makes no `hasHiddenLinks` call in sandbox or live mode and answers "unavailable",
so a confirm or a date change is refused there (fail closed).

**Tests**: `tests/system/interaction-hidden-writes.test.ts`, `tests/contract/record-store-interactions.test.ts`,
`interaction-safe-retries.test.ts`, `interaction-review-reads.test.ts`. The mock is early warning only (NFR-INT-11).
