# Threat model (D04): One-click Briefing Pack (F-030)

**Ready for review (G3); the security lead decides.** STRIDE for security, per element; LINDDUN for privacy on the new flows; rows for connectors and AI (OWASP Top 10 for LLM applications, 2025). Every threat has a control and a test from `test-strategy.md`, with that test's pass and fail criteria.

## Elements and trust boundaries

| Element | Boundary | New? |
|---|---|---|
| E1 Pack page and Briefings page (browser) | B1 browser ↔ BFF (F-004 token) | New screens |
| E2 Briefing module in the BFF (`services/bff/src/briefings/`) | inside the BFF | New |
| E3 Pack seal | crosses B1 both ways | New |
| E4 CON-11 `proposeBriefingLines` and the assistant mock / SYS-009 | B2 BFF ↔ assistant (F-019) | New operation |
| E5 Records reads (CON-08) and AI Suggestion log writer | B3 BFF ↔ Dataverse (F-005, F-020) | New targets on an existing writer |
| E6 Calendar read (CON-03, F-018 gateway) | B4 BFF ↔ Outlook (F-017) | Existing gateway, new caller |
| E7 Word and PDF files | leave B1 to the user's device | New |
| E8 Access log, outbox, SYS-011 | existing (F-006, F-008) | Existing |

## Security threats (STRIDE)

| ID | Element | Threat | Control | Test (pass / fail) |
|---|---|---|---|---|
| S-30-01 | E3 | **Spoofing / tampering**: a user edits the seal to mark a pack Reviewed or a line confirmed | HMAC-SHA-256 with a per-process key; constant-time compare; version, expiry and `oid` checks | T-SEAL-01: 409 or 403 and nothing written / any accepted |
| S-30-02 | E3 | **Spoofing**: another user replays someone's seal | `oid` in the seal equals the caller's; each request decided afresh (P7) | T-SEAL-01: 403 `seal_not_yours`, logged / accepted |
| S-30-03 | E1, E2 | **Tampering**: the browser sends AI wording the service did not produce, or "From records" wording | "From records" lines rebuilt from records; AI text accepted only when its digest matches an `ai-confirmed` line | T-EXP-01: 400 `confirmedTexts` / a file made |
| S-30-04 | E2 | **Elevation**: an Executive or Approver marks Reviewed or exports by direct call | F-006 `roleStep` create check on review and AI actions; export needs Reviewed | T-REV-01, T-EXP-01: 403 or 409, logged / 200 |
| S-30-05 | E2 | **Elevation**: an Engager exports records outside their right | `decideAction(…, "export", …)` for every id in `drawnOn` (G02-B interim: refused) | T-EXP-03: 403 with a fixed message / a file |
| S-30-06 | E2 | **Information disclosure**: a hidden record shows through a line, a count, a title or a gap | every read as the user; counts after filtering; hidden subject = 404 as missing (AM-04) | T-FENCE-01, T-HIST-01: key equality / any trace |
| S-30-07 | E4 | **Information disclosure**: an AI line quotes or summarises a record the user may not open | every citation re-checked; one failure drops the whole line, with the `denied` entry and alert | T-AI-02: line dropped, entry and alert / any part shown |
| S-30-08 | E5 | **Information disclosure through the log** (N1): a log row holds the id of a source more restricted than its target, readable by colleagues cleared only to the target | `isNoMoreRestricted` before asking and before writing; failing ids never become candidates | T-AI-05: no row holds the id; the colleague finds none / any trace |
| S-30-09 | E5 | **Tampering / repudiation**: a user writes or suppresses AI Suggestion rows | user tokens cannot write (F-020 RS-28a); the service writer creates only; no update path | T-AI-06; F-020's user-rule test re-run: no update and no user write / any |
| S-30-10 | E7 | **Information disclosure**: the hub keeps or sends a copy of a file | the file is made in memory and sent once as an attachment with `no-store`; no store call; F-027 pattern | T-EXP-06: no copy and no outbound call / any |
| S-30-11 | E7 | **Information disclosure**: a file loses its marking | marking in every page header and footer; "SIMULATED DATA" on every page; level = highest drawn on | T-EXP-02: on every page / missing on any |
| S-30-12 | E1 | **Tampering**: record text rendered as markup, a script or a link | text only; the only links are built by the BFF from `linkOf` | T-UI-02: characters only / any element made |
| S-30-13 | E2 | **Denial of service**: very large packs or bodies | the one table of caps (data-model §3 "Caps": read caps, pack caps, seal 61,000, body limits 4,000 / 70,000 / 100,000, 20 MB file); generate cuts the pack at the caps and never returns an oversize seal; 413 `too_large` over a body limit; rate limit | T-SEAL-03 (cut pack, seal ≤ 61,000, oversize bodies refused 413); T-SEAL-05; T-CTR-01 limits; T-EXP-02 size: 413 / crash |
| S-30-14 | E6 | **Information disclosure**: reading another person's calendar, or reading without opt-in | F-018 switch and opt-in check before any call; own calendar only (`forUser`) | T-MEET-01, T-MEET-03: 0 calls / any call |
| S-30-15 | E2, E8 | **Repudiation**: an export or refusal not logged | the export entry is written before sending (`alwaysLogged`); refusals give `access.denied` | T-EXP-04, T-EXP-03: one entry and one event / none |
| S-30-16 | E2 | **Elevation via the repeat key**: a kept reply goes to a caller now refused | each repeat decided afresh; only the request id is kept (P7) | T-AI-06 repeat; T-EXP-03 repeat after a move: refused and logged / kept reply given |
| S-30-17 | E3 | **Information disclosure**: the seal holds pack text | digests (the first 32 hex characters of a SHA-256, 128 bits; the payload is HMAC-covered, DEC-F030-17) and ids only | T-SEAL-02: no wording / any |

## Privacy threats (LINDDUN) for the new flows

| ID | Flow | Threat | Control | Test (pass / fail) |
|---|---|---|---|---|
| P-30-01 | Generate | **Linking**: a pack gathers everything about a named government person in one place | only direct links (B5); only what the user may open; no new field; nothing saved | T-GEN-07, T-REV-03: as the key, 0 rows / extra lines or rows |
| P-30-02 | Generate | **Identifying / disclosure** of opinion (status rating, notes, sentiment) | status point only for profile holders; other hidden values never; assessment not read without the profile | T-GEN-06, T-FENCE-03: none found / any |
| P-30-03 | AI lines | **Non-compliance (fairness)**: AI insights profile or judge a person | instructions forbid opinion, rating, ranking, prediction and sentiment; lines cite records; a person confirms each line | T-AI-10 (simulated); T-HAND-04 (sandbox): no marker / any |
| P-30-04 | Export | **Disclosure**: a downloaded file outlives the hub's controls | export only after review; marking; logged export event; compliance owner decides REG-006 (OI-06) | T-EXP-02, T-EXP-04 / missing marking or log |
| P-30-05 | Meetings | **Detecting / identifying**: invite details of outside people | only subject, time and work emails; no body; own calendar; opt-in; switch off by default | T-MEET-01, T-MEET-05 / body read or call without opt-in |
| P-30-06 | Log | **Linkability through the AI log** | references only; N1 rule; target-scope copy | T-AI-05, T-AI-06 / text or restricted id in a row |
| P-30-07 | Assistant request | **Disclosure** to SYS-009 | ids only, all `general`; the assistant reads only as the user | T-AI-09 / any other field |

## Connector and mock threats

| ID | Threat | Control | Test (pass / fail) |
|---|---|---|---|
| C-30-01 | The mock answers citations outside the candidates, so tests pass while the real agent might leak | AST-14 removes non-candidate citations, **and** the BFF drops them independently | T-AI-03: dropped / shown |
| C-30-02 | The connector carries out an activity in the reply (an action, a card, a write) | projection to declared properties; other activities dropped and counted | T-CTR-03 projection cases / carried out |
| C-30-03 | Simulated behaviour mistaken for evidence | the sandbox hand-off lists T-HAND-01 to 05; P18 / GTE-INT-06 | review at G5 / claimed as proof |

## AI-specific threats (OWASP Top 10 for LLM applications, 2025)

| ID | Item | Threat | Control | Test |
|---|---|---|---|---|
| A-30-01 | LLM01 Prompt injection | a trap in a record changes the lines | record text is data in the instructions; the reply can only cite and is re-checked; nothing is carried out | T-AI-11 (simulated); T-HAND-02 (sandbox) |
| A-30-02 | LLM02 Sensitive information disclosure | lines reveal restricted content to the wrong reader | candidates and the re-check as the user; N1 | T-AI-02, T-AI-05 |
| A-30-03 | LLM05 Improper output handling | AI text rendered as markup | text only | T-UI-02 |
| A-30-04 | LLM06 Excessive agency | the reply tries to act | the operation has no tools; projection drops actions | T-CTR-03 |
| A-30-05 | LLM09 Misinformation | a summary states something the records do not | "AI draft" label; a person confirms, edits or removes each line; sources shown for each | T-AI-01, T-REV-01; T-HAND-04 |
| A-30-06 | LLM10 Unbounded consumption | many packs exhaust assistant usage | per-client rate limit; one call per pack; the spend cap is F-034's (F-019 A-11) before sandbox | T-CTR-01 429 case |

## Residual risk

| ID | Risk | Why it remains | Owner |
|---|---|---|---|
| R-30-01 | The real agent's lines may state something not in the cited records, or carry an opinion | no hub control reads meaning; mitigated by the "AI draft" label, confirm-each-line and the sources shown | Security lead; T-HAND-04 is a sandbox entry criterion |
| R-30-02 | A downloaded file is beyond the hub's control once on the device | export only after review; marking; export event | Compliance owner (OI-06) |
| R-30-03 | The per-process seal key ends packs on restart and is not shared across instances | DEC-F030-01(b), before a second instance | Tech lead |
| R-30-04 | Untagged PDF is less accessible | the Word file is the accessible format; DEC-F030-13 | Product owner |

## Sources used

See `plan.md` "Sources used".
