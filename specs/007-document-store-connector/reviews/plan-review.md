# Independent review: plan gate

Pass: 3. Earlier review (pass 2) had 0 blocking findings and 6 worth-fixing items; plan feedback 2 (`review/plan-feedback-2.md`) then rejected the plan for one blocker found by the coordinator (OpenAPI did not parse) and listed six items. I checked those, then what the fixes changed. I relied on the existing G2 record for earlier gates and did not run the G3 check.

Blocking findings: 0

**Spec change since G2 (first item).** The spec is now `2ec56454077b` (**Observed**, `shasum -a 256`). It changed once more since pass 2: row 11 of `checklists/spec-changes.md` (OI-05, "F-008 merges first, no stub, no fallback") tightens a row and loosens nothing. Rows 1 to 11 are the full list of post-G2 changes; rows 1 to 10 were re-approved in feedback 2, and the person re-approves the spec at this gate.

## Earlier findings (pass 2 and feedback 2)

| Finding | Status | Where I checked |
|---|---|---|
| OpenAPI line 177 unquoted description (feedback 2 item 1) | **Fixed in the text; parse NOT confirmed** | Line 177 is now a quoted string. **Observed**: a scan for unquoted `summary`/`description`/`title` values holding `: ` or ` #`, and for unquoted flow-mapping descriptions, found none. A real YAML parse and the two JSON parses could not run (this session cannot approve the commands); the G3 pack says the same. `[Confirm]` is now the named open item OI-F007-RB (plan line 351, DEC-F007-11) |
| ADR-004 Context and Option A Pros | **Fixed** | Lines 5 and 7 now say "never reachable in both, and in neither only in the held state" |
| Spec OI-05 fallback | **Fixed** | `spec.md` line 546; `spec-changes.md` row 11 |
| architecture.md hash in `plan.md` and `threat-model.md` | **Fixed** | Both say `097a63122605`; **Observed** file hash is `097a63122605` |
| T-MOV-05 (4) held case | **Fixed** | `test-strategy.md` line 36: the error carries `IncompleteMove` with `holdState: "held_unreachable"` |
| "moving" status only in F-007 tests | **Fixed in DEC-F007-05**; pack item 1 of "how feedback 2 was applied" repeats it | `plan.md` line 339 |
| `features.yml` `depends_on` for F-008; unparsed contracts | Open for a person, as before | G3 pack section 5 and "Not run" |

## Blocking
None.

## Worth fixing
- `plan.md` line 3 and Sources line 388: the spec hash is given as `014c5bafeba5`. The spec now hashes to `2ec56454077b` (row 11 edited OI-05 after that hash was taken). The G3 pack has the current value. Fix: update both plan lines (and any hash for the spec elsewhere in the plan-stage files) so the approver is not shown a hash that does not match the file they are re-approving.
- Contract parse (feedback 2 item 1 asked for it to be recorded): still **not run**, so the blocker's fix is Inferred, not Observed. Parse `document-store-graph.openapi.yaml` and the two `*.schema.json` files before approving; if the YAML still fails, that is blocking.
- Spectral lint not run; P5 correctly not marked passed (pack item 11).

## Checked and found sound
- Every FR-001 to FR-037 and NFR-001 to NFR-004 is mapped to a design element and a named test; SC-004 maps to T-MOV-01 to 03, 05, 09, 12.
- Held state, delete guard and journal rule agree across spec, ADR-003, ADR-004 (Context, Pros and Decision), the port contract, data model, threat model and tests; ADR-004 no longer contradicts itself.
- Constitution Check lists P1 to P20 with controls; P5 "not run"; P6, P7, P12 are conditions, not passes; no waiver claimed.
- `docs/architecture/architecture.md` has the F-007 section with seven sequences, each with a failure path.
- Identities listed with reasons (user token on every user call; service only for set-up and the guarded removal); no direct call, no new package or service, no Graph scope added by the agent; the mock is test-only.
- Processing location recorded for every component; cost and rollback stated, run cost zero with the reason.
- Human-owned files untouched by the run: `git status` shows only the architecture document and feature, pack, approval and stop-note files.

## Assumed defaults for the approver
DEC-F007-17's back-off numbers (500 ms, doubling, 30,000 ms cap) are proposed; approving G3 confirms them. DEC-F007-05's result shape is "Proposed" and confirmed the same way. None contradicts an approved source or weakens a control.

Verdict: **Ready for human decision** (0 blocking; 2 worth fixing, one stale spec hash and the contract parse that a person must run).
