# CR-F016-05 — Backend body limit for the two interaction form writes (F-006/F-013 server rule)

**Status**: Proposed; decision DEC-F016-05 (architect; security lead consulted).

**Context**: the backend refuses a JSON body over 4,000 characters (`services/bff/src/server.ts:316-324`, **Observed**;
F-006's limit). An interaction carries five text fields of up to 4,000 characters each (F-005 schema), plus people and
topics, so a full form cannot be sent.

**Change**: a per-route limit of **32,000 characters** for `createInteraction` and `updateInteraction` only; every
other route keeps 4,000. The limit is declared in the route table, not by path matching, and the 400 still names
`body`. Each field's own limit is checked by the contract (`maxLength`), so 32,000 bounds the whole body only.

**Why not split the save**: one save must be all or nothing (FR-017); several requests could leave an interaction
without its people.

**Tests**: TS-10 (31,999 accepted; 32,001 refused 400 naming `body`; other routes still refuse 4,001); rate limit and
denial-of-service row T-13.
