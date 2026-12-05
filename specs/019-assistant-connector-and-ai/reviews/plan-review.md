# Independent review: plan gate

Blocking findings: 0

Pass: 2. Reviewed against `governance/prompts/reviews/E02-architecture-plan-review.prompt.md` and `E03-security-threat-review.prompt.md`. Following the later-pass rules in `prompts/independent-review.md`, this pass checks each pass-1 finding, checks what the fixes changed, and raises only new blocking findings. Reviewer: an independent run, read-only. The only file this run wrote is this review.

**Gate chain (Observed, 2026-12-05, this pass).**
- `check_gate.py --baseline`: PASSED. Waiver WVR-001 is noted.
- `check_gate.py --gate G2`: **STALE**, because `spec.md` changed after approval. This is the expected plan-stage case. The person re-approves `spec.md` at this gate.
- G3 was not checked, because it is the gate under review.

**What changed in `spec.md` since G2 (first item).** `checklists/spec-changes.md` lists 10 rows:
- Rows 1 to 4 come from the G2 approval note, as reported in pass 1.
- Rows 5 to 10 come from **Decision PF1** (`review/plan-feedback-1.md`):
  - FR-004;
  - the edge case "A source that was deleted or archived";
  - Story 2 scenario 6;
  - SC-012;
  - A-12;
  - the Labels line and the Clarifications session.

I read each of these places in `spec.md` (lines 7, 38, 59–61, 105, 236, 256, 342, 529). Each says the same thing:
- A source not found as the user (record or document, deleted or hidden) is `denied` and raises the alert.
- An archived record the user may still open is `withheld_unapproved_source` with no alert.

Nothing is loosened. For deleted sources the rule is stricter: they now raise the alert. FR-007 and SC-010 are unchanged. DEC-F019-13 interprets them (see below), as PF1 item 2 asked for a named decision rather than a spec change.

## Blocking

None.

## Worth fixing

Two pass-1 items stay open. Neither is a plan defect. The approver should know them before approving:

- **E09 (OWASP LLM review) and E12 (connector specification review) have not run.**
  - Where: `plan.md` P8 and "Post-design re-check"; `spec.md` governance flag.
  - PF1 item 8 gives both to the coordinator, to run on this revised plan before G3 is approved. This review covers E02 and E03 only.
- **Contract lint and parse have not run (GTE-ARCH-03).**
  - Where: `plan.md` P5; DEC-F019-11.
  - P5 is honestly marked NOT RUN. The first implement task now parses and validates all four contract files, including T-CTR-02 for the new `AnswerSource` rule. A person runs Spectral by G5.
  - I again read the changed `AnswerSource` block (`assistant-bff.openapi.yaml` lines 255–286) by eye. The structure is valid, but I did not run a parser.

## Earlier findings: fixed or not fixed

| # | Pass-1 finding | Status | Evidence (Observed) |
|---|---|---|---|
| B1 | Plan reversed the approved spec on deleted sources (DEC-F019-05) | **Fixed** (option (a), decided by PF1) | Spec changed and listed (rows 5–10); data-model SCK-02, SCK-03, SCK-04; ADR-F019-02 Decision, rejected alternative, consequences; research R-03; `architecture.md` lines 2610, 2619; threat I-09; new T-SCK-06 for a deleted record and a deleted document, with a body identical to T-SCK-01's; T-SCK-03 now names an archived record U1 can still open; SC-012 mapping updated; DEC-F019-05 **Decided**, security lead to confirm before G5 |
| W1 | E09 not run | Not fixed (by design: the coordinator runs it, PF1 item 8) | See "Worth fixing" |
| W2 | Assistant 401/403 had no BFF outcome | **Fixed** | data-model §1 row 16 and paragraph at line 25; contract lines 39–49; port case table line 34; connector spec §7 lines 63–64; `architecture.md` lines 2598–2599; threat E-03; T-FLT-07 (expired JWT → mock 401 via AST-01; JWT without the invoke permission → mock 403 via new AST-11); plan failure table |
| W3 | FR-007 "every question" vs refusals with no AI query entry | **Fixed** (named decision DEC-F019-13, PF1 item 2) | data-model §1 line 27; contract text; `architecture.md` line 2596; T-LOG-01 scoped to requests that pass the checks; new T-LOG-03; SC-010 mapping |
| W4 | `AnswerSource` did not require identity fields per kind | **Fixed** | `allOf` / `if` / `then`, which also forbids mixed fields; data-model §3; T-CTR-02 |
| W5 | Seed `title` missing from data-model §6 | **Fixed** | data-model §6 row at line 87: non-hidden display name, checked by SB-03, never shown by the BFF |
| W6 | FILTER-013 plant shape not covered by a CR | **Fixed** | data-model §8 (marker held on the plant); CR-F019-03 now names `data/synthetic/test-plants.ts` and the two optional fields |
| W7 | No threat row for the on-behalf-of exchange | **Fixed** | threat S-03 covers (a) audience, (b) cache place and lifetime, (c) the confidential-client credential; T-OBO-01 is a sandbox-only check for the security lead before the first sandbox run; `architecture.md` boundary 3 line 2559 |
| W8 | Constitution Check omitted GTE-SEC-03 | **Fixed** | `plan.md` P6; threat-model coverage line 70 lists B1 to B4 |
| W9 | G3 pack overstated the G2 result | **Fixed** | G3-pack §4 line 59 says G2 passed before the edit and is now STALE |
| W10 | DEC-F019-07 accepted a mode for any canonical field | **Fixed** (narrowed, as an assumption, most restrictive) | data-model §4 line 58: only A-06's seven `capture-item` fields; every other pair, hidden fields included, gets `400`; contract line 147; T-CTL-10; P16 wording updated |
| W11 | Contract lint not run | Not fixed (named gap, now with a first-task parse) | See "Worth fixing" |

## What the fixes changed, checked for breakage

- **AST-11 (new mock rule).** It is added consistently in:
  - data-model §10.2;
  - mock specification;
  - `plan.md` items 2 and P3, and project structure;
  - T-MCK-03 (now "AST-01 to AST-11").

  Real-shaped Entra tokens are still refused (T-MCK-02). AST-11 adds a 403 only for a valid *mock* JWT, so mock tokens still work only on mocks (E03-10).
- **Port's own `forbidden` (no user, or a `service` identity).** This now also maps to `200 ai_unavailable` through the same §1 row. That is acceptable: no call is made, the refusal is not shown as a hub sign-in failure, and T-ID-01 still proves the refusal.
- **DEC-F019-13 does not widen what is logged.** The assistant's own `throttled` (429) and `400 bad_request` still write exactly one AI query entry (data-model line 27). Only the BFF's own pre-question 401, 403 and 429 rely on F-006's refusal entry, and T-LOG-03 proves it.
- **DEC-F019-07's list includes `sentiment`.** This is the AI Field Mode for the capture proposal (FS-AIC-01, A-06). It is a mode value, not a route to hidden-field content. FR-005 and SB-03 still keep every hidden field out of the seed and the answers.
- **Pack hashes.** G3-pack §1 hashes for `spec.md`, `plan.md`, `research.md`, `data-model.md`, the BFF contract, the port contract, ADR-F019-02, `change-requests.md`, connector and mock specifications, `threat-model.md`, `test-strategy.md`, `clarifications-pending.md` and `architecture.md` all match the working tree (Observed, `shasum -a 256`). The fixes are not yet committed: the working tree holds them, and the driver's next snapshot will capture them.
- **Human-owned files.** No F-019 snapshot commit changed a human-owned file, except `governance/approvals/019-assistant-connector-and-ai/G2.yaml`. That file is the person's G2 approval, as noted in pass 1. Other differences from `main` under `governance/`, `.claude/` and `prompts/` come from the merged `chore/sdd-factory-setup` branch, not from this run.

**Noted, not raised.** This is unchanged text, so under the later-pass rules it is not a new finding:
- Data-model §10.1's lead-in (line 122) says "in order; the first failure withholds the answer". SCK-07 says `denied` wins over every other outcome.
- Read literally, a short-circuit on an earlier unapproved source would miss a later denied source's alert.
- SCK-07 and T-SCK-04 ("denied, wins over unapproved") state the intended rule. The tasks stage can make sure a test orders an unapproved source *before* a refused one.

## Checked and found sound

The pass-1 "sound" items (E02-1 to E02-11; E03-1 to E03-10) are unchanged except where the fixes above touched them. I re-checked those places:
- **E02-1.** The requirement-to-design map gives FR-004 → T-SCK-01 to T-SCK-06, FR-007 → T-LOG-01 to T-LOG-03, FR-010 → T-FLT-07, and FR-019 → T-CTL-10.
- **E02-6.** `architecture.md` §10 S1, S2 and S3 match the PF1 decisions.
- **E03-1.** Boundary coverage is now explicit and includes B2's on-behalf-of exchange.
- **E03-7.** The only new credential use (the confidential client, sandbox only) is listed under P6 with its reason and its check (T-OBO-01).

### Assumed defaults and decisions the approver confirms by approving G3

| Item | Default or decision | Note |
|---|---|---|
| DEC-F019-01 | Pack 2.5.0 → 2.6.0, all 25 seeds re-derived | A-04 |
| DEC-F019-02 | Four fixed test users (A-13) | — |
| DEC-F019-03 | ACCESS-019: user 1 sees it, user 3 does not; also routed to SYS-004 | A-08 |
| DEC-F019-05 | Not found as the user = `denied` + alert; archived and still openable = `withheld_unapproved_source` | **Decided** by PF1; security lead confirms before G5 |
| DEC-F019-06 | Attempt 20 s (test 8 s), budget 28 s, 1 retry, breaker 5 / 30 s, ≤ 2,000 characters, ≤ 50 sources, answer ≤ 20,000 characters | — |
| DEC-F019-07 | Field modes only for A-06's seven `capture-item` fields | Assumption, most restrictive |
| DEC-F019-08 | Mock on loopback 3445 | — |
| DEC-F019-09 | Document link uses F-024's route shape as a working value | — |
| DEC-F019-12 | Answers composed by template; six-week answer computed | — |
| DEC-F019-13 | No AI query entry for pre-question 401/403/BFF 429 | **Decided** (PF1 item 2) |
| DEC-F019-14 | ≤ 40 tasks; no task edits `spec.md` after G3 | **Decided** (PF1) |
| P-01, P-02 | No text in the mock status view; 90% within 30 s, measured over the seeded set | — |
| ADR-F019-03 | IA-07 deviation (synchronous, no queue) | For the architect |

Verdicts:
- E02: Ready for human decision.
- E03: Ready for human decision. The conditions are DEC-F019-04 (permission) and T-OBO-01 before any sandbox run, and E09 and E12 run by the coordinator before G3 approval.
