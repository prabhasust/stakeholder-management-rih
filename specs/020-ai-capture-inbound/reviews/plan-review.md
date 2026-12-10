# Independent review: plan gate

Pass: 1
Blocking findings: 0

Reviewed against E02 and E03, and the plan items of `prompts/author-self-check.md`. Read in full: `plan.md`, `checklists/spec-changes.md`, the G3 pack, `contracts/ai-capture-bff.openapi.yaml` and `data-model.md` §1 to §6. Read in part: `threat-model.md`, `test-strategy.md` and `docs/architecture/architecture.md` §20, checked for structure and for the cross-references named below. Not read line by line: ADR-F020-01 to 05, the D11 and D15 deltas, `privacy-assessment.md`, `ring-fencing-residency.md`, `cost-model.md`, `research.md`, `quickstart.md` and the other four contracts.

Observed in this session: every hash I recomputed (plan, spec, data-model, BFF contract, architecture) matches the G3 pack. The relative `$ref`s of the BFF contract resolve (`RequestId`, `NoStore`, `RetryAfter`, and `Date` in F-014's contract). I did not parse the machine-readable contracts as a whole, and I did not run Spectral. `check_gate.py --gate G2` reports STALE, which is expected here. I relied on the G0 and G1 records and did not run the G3 check.

## First item: what changed in `spec.md` since G2 (for re-approval)
Four rows in `checklists/spec-changes.md`:
1. Story 7 sc. 4: stale "(unless Q2 approves…)" replaced. This is a wording fix and matches my spec-review finding.
2. `clarifications-pending.md` Q2: no baseline change request is raised. This is a wording fix and matches my spec-review finding.
3. The edge case for a summary over 4,000 characters is now dropped, not shown for editing (DEC-F020-14). **This changes behaviour**, although the pack §6 says "No requirement… changes". It narrows a **Proposal**-labelled edge case, and the reason (log row and `summary` both ≤ 4,000) is sound. The approver should know it is a behaviour change.
4. Status line.

## Blocking
None.

## Worth fixing
- `contracts/ai-capture-bff.openapi.yaml` (`requestCaptureProposal` description) and `spec.md` FR-008 say a late reply is "discarded unlogged". `data-model.md` §1.4 row `discarded_item_closed` and `test-strategy.md` T-WAIT-02 say the same event writes one AI query entry with that outcome. §1.4 even says "discarded unlogged" in the same row that defines the entry. The spec edge case only says "no log rows are written". An implementer cannot satisfy both readings. Fix: say in the contract and data-model that "unlogged" means no AI Suggestion log rows, and that the AI query entry is still written (or drop the outcome and the entry). Either way, state that the DEC-F020-15 reading is the one the product owner accepts at G3.
- `plan.md` AC-03 with `ai-capture-bff.openapi.yaml` `AcceptedCommitment`: `accepted` means an entry "equal to the draft", but `AcceptedCommitment` requires a non-null `owner` and `dueDate` and has no `dateAsWritten`, while `DraftCommitment` allows both to be null. A draft with a vague date or no owner can therefore never be `accepted`, only `edited`. Say so in AC-03, and say which of `commitment_incomplete` or `ai_outcome_mismatch` is returned when a null-field draft is sent as `accepted`. Add that case to T-CNF-02.
- `ConfirmAiPart.outcomes` uses `uniqueItems: true` on objects. Two outcomes for one `valueId` with different states are "unique" to a schema validator, so the schema does not enforce "exactly one". AC-02 does, on the server. Add a test that sends duplicates, and do not rely on the schema.
- Contract lint and parse were not run (P5 is correctly marked not passed; DEC-F020-17). The approver should know that G3 is being approved on unparsed contracts. The risk is low, because the references I checked resolve.
- `plan.md` P8 row: "PASS for G3 evidence" while E09 has not run. The row says so, but the approver should not read PASS as the AI-safety result.

## Checked and found sound
- Constitution Check lists all 21 principles with controls and evidence, and conditions are not passed by narrative: P5, P6, P7, P9, P12 and P14 are conditions, and E09 and E12 are "not run".
- Every FR-001 to FR-039 and NFR-001 to NFR-004 maps to a component and a test. SC-001 to SC-009 map to tests via `test-strategy.md`.
- The BFF contract: both doors have 400, 401, 403, 429 and 503 (and 404 where an item is addressed), Problem bodies, `additionalProperties: false`, `x-data-class` on scalars, an empty-body rule and a rate-limit statement. A hidden record and a missing record are answered alike (404).
- States, outcomes, field names and caps agree between plan, data-model and contract (`proposalState`, `aiOutcome`, the `field` enum, the 52-row cap, `aiProposal` JSON size arithmetic).
- No direct browser call. The direct-calls table is empty, and no Graph scope is added. Service identities are listed with a reason; the departure from P6 "create-only" is named in Complexity Tracking, has a drafted waiver (WVR-F020-01) and a fallback (ADR-F020-05 option 3).
- Architecture §20 exists with context and container deltas, trust boundaries, data flows, seven sequences with failure paths, processing locations and rollback.
- Cost and rollback are stated, and the zero run cost is explained (no live mode without a spend cap). No new package or runtime; versions and commands are exact.
- `AGENTS.md`, `CLAUDE.md` and the constitution are not edited. The plan skips the agent-context step as required.

## Assumed defaults and items for the approver
| Item | Default or state | Contradicts a source? |
|---|---|---|
| DEC-F020-02 and WVR-F020-01 (log writer with one outcome update) | **Open; the plan says decide before approving G3** | Departs from constitution P6 "create-only" unless the waiver is granted; the fallback is stated |
| E09 and E12 not run | The coordinator runs them (G2 note, WVR-002) | n/a |
| CR-F020-02 (b): sentiment default Off, overriding F-019 FR-019 | Q4, decided at G2 | No |
| DEC-F020-14 summary over 4,000 dropped (spec change row 3) | Proposed | No |
| DEC-F020-16 (inbound `opinion` vs SYS-009 `data_classes`); DEC-F020-17; DEC-F020-18 | Open, each with an owner and a later gate | No; not marked satisfied |
| DEC-F020-03 to 15 | Proposed; confirmed by approving G3 | None contradicts a source |

Verdict: Ready for human decision, once the approver has decided DEC-F020-02 and WVR-F020-01.
