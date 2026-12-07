Ready for review

# G2 pack — F-040 Azure Integration Services Connector — prepared by agent for human review (revision 3, after spec feedback 2)

## 1. What you are approving

| File | SHA-256 |
|---|---|
| `specs/040-azure-integration-services-connector/spec.md` | `a152ad18238547b40558255acaa04f6e4f7e2e9d9e5e435b6e11097dc7d2d201` |
| `specs/040-azure-integration-services-connector/checklists/requirements.md` | `e20098edd72b17a72ebd3f0ec6395a280eb8a80fee2ef48836d7a31af51661a3` |
| `specs/040-azure-integration-services-connector/clarifications-pending.md` | `9024076a3208a6bca52bb22ff8f6a628c534a094d9e6ebbb63419b38749a6ac7` |
| `specs/040-azure-integration-services-connector/review/impact.md` | `79fefa97074ec599802dd59ffb3c9df4f512c7d0bc38b49d102cc5d5d2c25e44` |
| `.specify/feature.json` | `9eb775ffb12905582f54c28f2a4bb85b2fa2c52bb75de231a1af9de5036eb940` |

Hashes from `python3 governance/scripts/check_gate.py --hash` (**Observed**, this session, after the last edit).

## 2. Summary in five lines

- CON-22 (SYS-020) is built to six operations, counting receive from a queue and from a subscription as one: publish to a queue, publish to a topic, receive, settle, list held-aside messages, start a named workflow (A12, O20; Q5 decided). It always acts as the hub's service identity.
- IT-118 is the core proof: a message is received exactly once; a malformed or repeatedly failing message is held aside and reported; retries follow IA-09 and IA-10 (only time-outs, 429, 502, 503, 504; jitter; capped); "timed out" means "outcome unknown", and a republish with the same identifier is held once.
- The catalogue approves **no** data class for SYS-020, so the connector fails closed and sends nothing (OI-04, parked for the compliance owner). Tests that need a class use a test-only setting that changes no catalogue entry.
- A messaging mock with the five fault modes, mock-only tokens, request log, status view with the SIMULATED DATA marker, and reset; seed of 100 ([Proposed], SYN 8.3) ±5% (Q6 decision) messages plus 2 fault fixtures, about commitments, positions and risks in Network at General or Sensitive (seed-only rule until OI-05).
- Answer-key entries for every seed item and connector test (SYN-KEY-06). Live use is out of scope; SYS-020 stays `not_approved`.

## 3. Trace coverage

**Observed** (from the `spec.md` scope coverage table): covered: CON-22, SIM §3.6 (IT-118), SIM §5.17 Messaging row, A12, SIM-CON-01 to 08 and 10, SIM-MCK-01 and 03 to 18, SIM-M365-01, 02, 04, 05, SIM-DAT-10, SIM-ENV-04, 05, SIM-PRN-01, 04, 08, 10, 12, 13, IT-41, 42, 47, 48, 49, 101, 102, 118; SYN §8.3 CON-22 row, SYN-EXT-01 to 04, SYN-SEED-01 to 05, SYN-TIM-01, SYN-KEY-04, SYN-KEY-06, SYN §9.6 fault fixtures, SYN-CHK-15 to 19; NFR-INT-03, 05, 07 to 11, NFR-AVL-11, NFR-ARC-02, NFR-SEC-A11, D01, D07; IA-09, IA-10; manifest decisions 2, 4 and 6. Used, not covered: manifest decision 3 (integration console, F-047).

**Partial**: SIM-MCK-02 (hosting is F-011), SIM-MCK-09, IT-40, SIM-SBX-01/02 (sandbox half run by a person), NFR-INT-13 (full IT-127 run is F-036), NFR-PERF-10 (headroom measure at F-036, Q7).

**Out of scope, with carrier or reason**: SYN-SEED-06 (assistant mock seed, F-019); SIM-CON-09, NFR-INT-02, NFR-INT-12 (live use, out by brief); IT-127 (F-036); SIM-M365-03 (no subscriptions), SIM-M365-06 (release process, F-036); SYN-EXT-05 (not a generic stand-in); SYN-CHK-08 (covers section 9 volumes; the 5% is the Q6 decision); FS O20 (no hub function yet); manifest decisions 1 (no AI output added) and 5 (no new name; cast screening is F-048).

## 4. Review results

- **Observed**: quality checklist: 16 of 16 items pass.
- **Observed**: `[NEEDS CLARIFICATION]` count in `spec.md`: 0. "assumed - pending review" lines in `spec.md`: 0.
- **Observed**: E01 independent spec review pass 1: 2 blocking, 8 worth fixing, all addressed in revision 2. Pass 2 (`reviews/spec-review.md`): 0 blocking, 0 worth fixing; all 10 pass-1 findings fixed.

## 5. Decisions and open items

Decided in spec feedback 1 (coordinator agent for the product owner, overnight delegation of 4 December 2026), re-issued with the same text as spec feedback 2:

| Q | Decision | Where |
|---|---|---|
| Q2 | Message = id, event kind, record id, event time, scope, sensitivity; no text, title, name or opinion; event kinds FS-NOT-01 to 04 (commitment, position, risk), always "commitment overdue" | FR-008, data table |
| Q4 | Mock accepts only the hub's service identity | FR-021, Story 4 scenario 12 |
| Q5 | Six operations (receive from a queue or a subscription counted as one); held aside when malformed or at the max delivery count | FR-001, FR-004 |
| Q6 | Seed 100 ([Proposed], SYN 8.3) within 5% (part of this decision) plus 2 fault fixtures | FR-025, Story 4 scenario 7 |
| Q7 | Headroom measure at F-036; test-only limiter, time-out, retry cap and breaker period now (values OI-06) | NFR-002, FR-005 |
| Q8 | Placeholder residency = not recorded; manifest decision 6 records no sandbox region; fail closed | FR-011 |

Open:

| # | Item | Owner | Due |
|---|---|---|---|
| OI-04 (Q1, parked) | Data classes SYS-020 may receive (catalogue change); recommended `general` only; fail closed meanwhile | Compliance owner | G3 |
| OI-05 (Q3, parked) | Does a message of identifiers, event kind, time and labels hold restricted content when its record is in a ring-fenced scope? Options (a), (b), (c); seed-only Network rule meanwhile | Compliance owner | G3 |
| OI-06 | Time-out, retry cap and breaker period for SYS-020 (absent from the catalogue) | Tech lead | G3 |
| OI-01 | ADR for SYS-020; lists each enabled workflow with what it sends onward and to whom, approved by the security lead before it is listed | Architect; security lead | G3 |
| OI-02 | Service identity's Azure permission recorded and approved | Security lead | G3 / before sandbox |
| OI-03 | Sandbox region recorded | Person running sandbox | Before sandbox |
| A-03 | SIM §5.18 rules apply to §5.17 mocks | Product owner | G2 |
| A-06 | FS-NOT-06 not used as an event kind (most restrictive reading) | Product owner | G3 |
| P-01 | Pack version = minor increase of base branch (2.5.0 → 2.6.0), as F-007 D4 | Product owner | G2 |
| P-02 | Unsourced edge-case behaviours (empty receive, no order promise, held-aside not resent, oversize refused, duplicate workflow call, person-related event kind refused as "bad data") | Tech lead | G2 |
| — | REG-001, 002, 009, 010 applicability | Compliance owner | Not decided here |

## 6. Changes since last pack

Revision 2 was rejected with `specs/040-azure-integration-services-connector/review/spec-feedback-2.md` (`aa011615131b`). Apart from its title, its text is the same as feedback 1. Each of its 12 points was checked against the files and found already applied (see the revision 2 list below). Changes in revision 3:

- Coverage rows added for manifest decisions 1 (not applicable), 3 (used: F-047) and 5 (not applicable; cast screening is F-048). They come from the self-check item "decisions already made are applied".
- The labels line, `clarifications-pending.md`, `checklists/requirements.md` (validation run 4) and `review/impact.md` now record feedback 2. The spec's Sources table lists it.
- No requirement, scenario, success criterion, decision or open item changed.

Revision 2 changes, made for feedback 1 (and repeated by feedback 2):

Revision 1 was rejected with `specs/040-azure-integration-services-connector/review/spec-feedback-1.md` (`133a44514dab`). Changes:

1. Q1 parked as OI-04; marker removed from FR-007; test-only class setting for every test that needs a class.
2. Q3 rewritten as the direct question, parked as OI-05 with options (a) to (c); Retail-facing rationale removed; SIM §5.6 and §8 row 11 cited; FR-009, Story 4 scenarios 7 and 8, data table, SC-006 reworded as a seed-only rule replaced by the OI-05 answer.
3. Story 2 scenario 3, FR-005, SC-003: "timed out" = "outcome unknown"; republish with the same identifier held once (FR-003); "mock holds no copy" clause deleted; FR-018 forbids mock-only drops (CF-13, SIM-MCK-09).
4. FR-005 cites IA-09, IA-10 with retryable replies, no other 4xx retry, jitter, attempt cap; new Story 2 scenario 6 (400 or 403 not retried), FR-016 test, SC-003; OI-06.
5. FR-008 event kinds limited to FS-NOT-01 to 04; FS-NOT-05 and 07 dropped (FS-NOT-06 too, A-06).
6. FR-025 and Story 4 scenario 7: 100 is [Proposed]; 5% is part of Q6; SYN-CHK-08 no longer cited (out of scope row); SYN-CHK-19 kept.
7. FR-018, Story 4 scenario 14, SC-012: SIMULATED DATA marker on the status view (SIM-PRN-08).
8. Actors table, hub service identity: Network scope, General and Sensitive (seed rule).
9. OI-01 extended with the workflow listing and security-lead approval.
10. Q8 and FR-011 cite manifest decision 6 and say it records no sandbox region.
11. "Six operations" used in FR-001, Q5 and this pack.
12. Q2, Q4 to Q8 moved to "Decided" in `clarifications-pending.md`; every "assumed - pending review" label replaced.

Downstream impact: `review/impact.md` (no plan, tasks or code yet).

## 7. Agent self-check

- **Observed**: the specify list in `prompts/author-self-check.md` re-applied after the edits: coverage rows updated for renumbered Story 2 scenarios, IA-09/10, SIM-PRN-08, SYN-CHK-08 and decision 6; numbers restated (100, 5%, 10 s, 429, 400, 403, 502, 503, 504, five minutes, 2 fixtures); every new requirement clause has a scenario or SC; catalogue IDs used; AI flag Yes (WVR-002); no marker left; decisions labelled as decided by spec feedback 1, not by the agent.
- **Not run**: `check_gate.py --gate` in this round (applying feedback is not a gated stage).
- **Not run / not applicable**: build, test, lint, type check, scan, residency, Graph scopes; specification stage, no code.
- Agent context file update: not made (AGENTS.md and CLAUDE.md are human-owned).
- `INJECTION-SUSPECT`: none.

## 8. Recommendation

**Agent recommendation, not a decision**: approve G2 with OI-04, OI-05 and OI-06 tracked to G3. The spec fails closed for both parked questions: nothing is sent while OI-04 is open, and the seed holds only Network records at General or Sensitive until OI-05 is answered.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/templates/F15-gate-pack-template.md` | F15 2.0.0 | `81efab523a1d` |
| `governance/baseline/BASELINE-MANIFEST.md` | Unversioned | `11ac1faacfb9` |
| `governance/baseline/integration-simulation-spec.md` | v1.5 | `8c40d051c99b` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
| `governance/baseline/nfr-spec.md` | v1.5 | `aa7beebf95af` |
| `governance/baseline/functional-spec.md` | v1.5 | `40af607252ed` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/regulatory/domain-overlay-applicability.md` | 2.4.0 | `fd8752be20b0` |
| `specs/040-azure-integration-services-connector/review/spec-feedback-1.md` | Feedback 1 | `133a44514dab` |
| `specs/040-azure-integration-services-connector/review/spec-feedback-2.md` | Feedback 2 | `aa011615131b` |
| `specs/040-azure-integration-services-connector/reviews/spec-review.md` | Pass 2 | `fe9f54ecc1e7` |
| `features.yml` | Draft backlog | `1e6a6a679132` |
| `prompts/author-self-check.md` | Unversioned | `1bc0523273b1` |
| `prompts/apply-feedback.md` | Unversioned | `47bed2215f50` |

Waiting for human decision on G2.
