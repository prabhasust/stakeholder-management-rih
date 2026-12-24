# plan gate feedback #1

F-029 plan gate (G3), round 1: sent back by the product owner on the coordinator's evidence. The independent review (pass 1) found 0 blocking, but the plan was written on a base 13 days old (merge base 0978795eb5, 7 Dec 2026; 22 features have merged since, pack 2.10.0 then, 2.34.0 now). Its line references, pack version, ports, contract and profile versions must be checked against the current code before the plan is approved.

Ruling 1 (base): the revise round starts by merging chore/sdd-factory-setup into sdd/F-029 and resolving the conflicts, keeping every earlier feature's work. Then re-check every plan statement that names current code: server.ts route order and line numbers, the environment profile version (the plan proposes 1.5.0), the served-contracts inventory, the pack version (DEC-F029-01: the next free minor after the base's), mock ports, F-019's assistant contract and doors as they are now. Record what changed in research.md.

Ruling 2 (health routes, review item 1): say that IFC-04 and T-AUTH-05 cover every route except /health/live and /health/ready, which carry no token and return no data; add a test that the health routes return no record or assistant data.

Ruling 3 (hub-client default, item 2): do not rely on the Teams tab using the web client id. Make the hub-client list an explicit profile setting with no default; absent means fail closed, as the approved list does.

Ruling 4 (contract, items 3 and 4): declare the 404 with no body in assistant-interface.openapi.yaml and allow it in Problem.status (or give it its own reply), so T-CTR-01 can pass. Parse the contract, check every $ref and run Spectral with the repository ruleset; record the result.

Ruling 5 (name read size, item 5): state the expected maximum number of people a user may open in production (from the baseline volumes or as an ASSUMPTION), whether the read pages, and what the reply is when it does not finish inside the gateway time limit (fail closed: no answer, the fixed ask-in-hub or unavailable reply).

Ruling 6 (threat model, item 6): T-AUTH-01 names one status per case (no oid, no hub role); add the threat and test for the rate limit running before the token check and say what the per-client key is before a client is verified (most restrictive: one shared key for unverified callers); add "read once per request, as the user" to the Elements table.

Ruling 7 (small, item 8): align "two operations" with the contract (four, with the health checks); add residency and graph-scopes to the plan's checks run.

Ruling 8 (reviews): the E04, E09, E12 and E14 reviews named in DEC-F029-10 are arranged by the coordinator after this round, not by the builder. Leave them open in the plan.

The defaults the review lists (DEC-F029-01 to -07, -12, profile lists that fail closed) stand, with DEC-F029-01 re-taken against the current base.

Test values: use obvious fake values under 10 characters, and never put them next to words such as key, token, secret or password.
