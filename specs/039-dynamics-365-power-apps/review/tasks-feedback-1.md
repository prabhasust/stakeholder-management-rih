# tasks gate feedback #1

F-039 tasks gate, round 1: rejected by the coordinator under DLG-001 (most restrictive option).

1. H1 (T001 and T003; the served-contracts guard): take option B, which keeps `npm test` green. List `f039-bff.openapi.yaml` (and the other two F-039 OpenAPI files) in `SERVED_CONTRACTS` in an early task, before any task that runs the full guard. Do the T003 listing first. T001's "`npm test` passes on the base" then holds as written.
2. Fix every "worth fixing" item in `reviews/tasks-review.md`: T021/T023, T032, T035, T044/T047, T049, T054, T051, T060/T064 and the `analysis.md` points.
3. Task count: do not split F-039 and do not drop stories. The 64-against-40 size is a product owner decision (as for F-033 and F-035), held by the coordinator; no build starts until it is made. Keep every task, keep the count accurate in the pack, and list each story's tasks so a split could be named quickly if the owner chooses one.

Test values: no credential-like values anywhere. Use obvious fakes such as "test-token-not-a-secret".
