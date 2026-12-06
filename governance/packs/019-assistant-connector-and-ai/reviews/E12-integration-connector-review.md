# E12 integration and connector review: F-019 (CON-11 and its mock), plan gate (G3)

Independent read-only reviewer, run by the coordinator on 5 Dec 2026 (prompt E12). Baseline hash check not run by the reviewer (no shell).

**Blocking findings: 2.** Verdict: not ready until B1 and B2 are fixed.

| ID | Severity | Location | Finding | Fix | Requirement |
|---|---|---|---|---|---|
| B1 | High | contracts/*.openapi.yaml, all schemas | No x-data-class on any field | Class on every field; filter map read from the contract | API-09, E12 check 4 |
| B2 | High | connector-specification §7; assistant-port.md; DEC-F019-06 | Retries 404 and 500 | No retry for 404 and 500, or a deviation ADR | IA-09, CF-10 |
| W1 | Medium | data-model §12 | Default location makes the filter refuse every send | State the location passed per mode | CF-09, CF-12 |
| W2 | Medium | vendor contract Activity.type | Closed enum contradicts "dropped" | Open string; drop in reply-reader.ts | CF-13 |
| W3 | Medium | connector spec §6 | Breaker failure set undefined | Count timeout, unavailable, throttled only; test | IA-10 |
| W4 | Medium | vendor contract header | Mock header sent by mode check | Inject through settings | CF-19 |
| W5 | Medium | architecture §10.4 | No on-behalf-of sign-in sequence | Add it with its failure path | E12 check 10 |
| W6 | Low | plan F-002 list | Rate limiter not wired | Name createPerUserRateLimiter | CF-07 |
| W7 | Low | plan structure | citation-mapping.ts; no semantics mapping spec | Rename to mapping.ts; note the gap | CF-03 |
| W8 | Low | seed and answer-key schemas | No data classes | Add x-data-class | API-09 |
| W9 | Low | reply-reader.ts design | No-citation outcome decided in the connector | Move to the BFF | CF-04 |
| W10 | Advisory | RetryAfter | Date form not handled | Accept and map it | — |

Checked and found sound: checks 1, 2, 3, 5, 7, 8 (apart from W1), 9, 10 (apart from W5), 11 (apart from W4), 12, 13. INJECTION-SUSPECT: none.

Decided in plan feedback 2 (items 1 to 11).
