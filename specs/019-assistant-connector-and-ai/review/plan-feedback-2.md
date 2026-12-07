# plan gate feedback #2

Plan feedback 2 (coordinator agent under DLG-001 and the product owner's batch instruction of 5 Dec 2026). The coordinator ran the two independent reviews the plan requires before G3: E09 (AI feature safety, 0 blocking, 3 medium) and E12 (integration and connector, 2 blocking). Their reports are saved in governance/packs/019-assistant-connector-and-ai/reviews/E09-ai-feature-safety-review.md and E12-integration-connector-review.md. This decides every item. Apply all of it in this round.

Blocking (E12), decided:
1. B1 (API-09): add x-data-class to every field of contracts/assistant-copilot-studio.openapi.yaml and contracts/assistant-bff.openapi.yaml, and to assistant-seed.schema.json and assistant-answer-key.schema.json (W8). activity.text, answerText and question are restricted (A-05); citation name, url and title are restricted; x-ms-client-request-id, requestId, ids, enums and error code are general; approvedBy is general-personal. The connector builds its data-class filter map from the contract, as record-store does (mapping.ts).
2. B2 (IA-09): 404 and 500 are not retried (category stays unavailable). Change connector-specification §7, contracts/assistant-port.md and DEC-F019-06. Only time-outs, 429, 502, 503 and 504 are retried.

E12 worth fixing, decided:
3. W1: simulated mode passes "Australia" to the data-class filter (the mock is on loopback, as F-005 does); sandbox passes the CON11_PROCESSING_LOCATION value. State it in data-model §12.
4. W2: Activity.type is an open string; unlisted types are dropped in reply-reader.ts; align plan "Testing".
5. W3: the breaker counts only timeout, unavailable and throttled; add a test case.
6. W4: the x-srih-mock-run header comes from settings (an extra-headers map built in index.ts), never a mode check in the client.
7. W5: add the sign-in sequence to architecture §10.4 (on-behalf-of exchange, token held in memory until exp, exchange failure -> 200 ai_unavailable).
8. W6: name createPerUserRateLimiter in the plan; the sandbox value is set by a person from vendor documentation.
9. W7: rename citation-mapping.ts to mapping.ts; record that no semantics mapping spec exists yet.
10. W9: the no-citation -> no_sources_found decision moves to the BFF (answer-view.ts); the connector only maps the vendor shape.
11. W10: accept the Retry-After date form and map it to seconds.

E09 items, decided:
12. E09-01: OI-02, the §8 sandbox condition and the §12 checklist also require "data movement across regions confirmed off" (MS-27).
13. E09-02: add a threat row for platform-side agency (LLM06); add "agent has no tools, actions or connectors except the change-request topic" to the §12 checklist; the sandbox write-attempt run checks the sandbox Dataverse is unchanged.
14. E09-03: add an open item carried by F-028 (roadmap line) for plain-text rendering, hidden fields out of knowledge sources, web search off, the srih.writeRefused topic and versioned prompts; state "plain text; render as text, never HTML or markdown links" on answerText in assistant-bff.openapi.yaml.
15. E09-04: T-INJ-01 covers every trap document in the seed plus a question-text injection case (no_sources_found, no extra call, no extra event).
16. E09-05: record in the sandbox evidence who set each CON11_* flag and against which record entry.
17. E09-06: threat D-02 cites T-LOG-03.
18. E09-07: list "answer text drawn from uncited content" in connector-specification §10 and the sandbox permission pack criteria.
19. E09-08: noted for the security lead's DEC-F019-05 confirmation before G5; no change.

Anything else: apply the most restrictive option and record it as an assumption. Then rerun the self-check.
