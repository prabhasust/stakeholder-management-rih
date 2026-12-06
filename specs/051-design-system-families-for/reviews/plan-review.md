# Independent review: plan gate

Pass: 1

Blocking findings: 0

Reviewed against `prompts/independent-review.md`, E02, E03 and `prompts/author-self-check.md` (plan and checklist section). Evidence labels: **Observed** = I ran or read it in this session; **Inferred** = reasoned.

**First item: what changed in the spec since G2.** Nothing. **Observed**: `shasum -a 256 spec.md` gives `e8e1218eda3d…`, the hash in `G2.yaml`, and `checklists/spec-changes.md` says "None". G2 is not stale on spec grounds. The plan's pack hashes for `plan.md`, `contracts/families-ui.md`, `data-model.md`, `threat-model.md` and `checklists/open-items.md` match the files (**Observed**).

I could not run `check_gate.py` (the sandbox asked for approval and this session is non-interactive). I relied on the spec hash match and the G2 record. The gate check for G2 is `not run`.

## Blocking
None.

## Worth fixing
- `checklists/open-items.md` OI-F051-01 and `plan.md` Constitution Check, "Source conflict": FS §9.2, §9.5 and S1 say capitals; FR-032 says sentence case. A4 rule 4 says to raise G02 and not to choose. The plan follows the spec and defers the call to G5. I did not make this blocking because FR-032 is the product owner's decision of 7 Dec 2026, G2 approved it, and `ADR-F051-02` makes it one token value to reverse. Fix: have the approver record at G3 that the owner's decision settles the conflict for this build, and ask the baseline owner for the FS change note then, not at G5. Until it is recorded, the plan departs from the baseline in a way the Order of authority (A4 rule 1) does not allow.
- `test-strategy.md` TS-08 and `threat-model.md` T-51-02 say a Home card is "absent for a refused one (404)". `contracts/families-ui.md` §2.7 and §6, and the plan's "Dependency down" table, say a rejected `load()` shows F-013's problem message in that row. The two disagree for 403 and 404. Fix: state one rule. For example: a door that returns an empty list shows the empty state; a rejection shows the message. Then make TS-08 test that rule.
- `data-model.md` §2.2 and `families-ui.md` §2.7: `HomeCardItem.trust: TrustFacts` is supplied by the registering feature's code. ADR-F050-02 says trust facts are worked out by the backend. Fix: say that `trust` must come from the door's reply, and add a TS-08 check that the strip equals the reply.
- `contracts/families-answer-key.schema.json` `entry`: `kind` is not tied to the `expected` shape. A `kind: "greeting"` entry with `groups` would pass. Fix: add `if/then` per `kind`, or one `oneOf` branch per kind. TS-01's "refuses a bad case" test needs it.
- `plan.md` P5 row and OI-F051-03 say the contracts were not machine-parsed. **Observed**: both JSON schemas parse as valid JSON (`jq -e .`). They have not been compiled with ajv and ajv-formats. Both are already in `package.json`, so TS-01 can do it. The plan can drop "not yet machine-parsed" to "parsed as JSON; ajv compile is TS-01".
- `plan.md` and `families-ui.md` §2.2 cover the header only. F-010's `BottomBar.tsx` keeps reserved places for Capture, Ask and Search under 768 px (**Observed**, F-010 FR-009, FR-023). The plan does not say whether the new search entry shows in the phone header or the bottom-bar Search place stays reserved. Fix: add one line to R-05 or `families-ui.md` §2.2, and one TS-05 assertion at 375 px.
- `plan.md` line 7: `setup-plan.sh` did not run and the plan template was copied by hand. Not a defect in the design, but the approver should know. Fix: none needed beyond keeping the note.
- `G2.yaml` has `conditions: []` while its notes carry four conditions. The plan treats the four as binding and I checked it does (1 in the Task estimate and `moved-out.md`, 2 in `families-ui.md` §2.9, 3 in the header controls ADR, 4 in research R-16 and R-17). I did not check R-16 and R-17 line by line. Fix: none for the plan.

### Assumed defaults for the approver (confirmed by approving)
| Item | Default in the plan | Note |
|---|---|---|
| OI-F051-02 | Add the board and matrix to F-021 and F-023 briefs | Hand-off only. F-021 and F-023 have not agreed to it |
| OI-F051-06 | Pack version is the next free minor at build time | The answer-key `packVersion` pattern allows 2.0 to 2.19 |
| OI-F051-07 | Add glossary terms (work item, table twin, reference date, Home card, header control) | Glossary is human-owned |
| OI-F051-08 | F-025's sentiment form shows the BRU-14 reminder | Later feature |
| OI-F051-09 | Sign-in mark letter from `appName` when loaded, else "S" | Tech lead at G4 |
| OI-F051-04 and -05 | D14 confirmed; REG-004 not engaged | Compliance owner decides at G3 |

## Checked and found sound
- **E02-1 requirement map**: every FR-001 to FR-045, NFR-001 to NFR-003 and SC-001 to SC-015 maps to a component and a TS. FR-004 and FR-005 are marked moved, not dropped.
- **40-task cap (FR-045, G2 condition 1)**: I recounted the phases: 15, 12, 9 and 2 give 38. The board and matrix add 4, giving 42, which is over 40. `review/moved-out.md` lists the parts that move (FR-004, FR-005, Story 1 scenarios 6 to 9, and parts of SC-001, FR-018, FR-019, FR-023, FR-024, FR-028, FR-029 and FR-030). Story 0 is whole and in phase 1, with a stop after it (SC-015).
- **E02-2 and E02-11 Constitution Check**: P1 to P20 are each mapped to a `GTE-` control or "none in catalogue" with evidence. Open items are marked Open, not passed. Architecture §14 (**Observed** in the diff) has context, containers, boundaries, flows and four sequences with failure paths.
- **E02-3 and E02-10 new technology**: none. No new package, font, service or licence (Technical Context; T-51-15). ADR-F051-01 and -02 state real alternatives. Three change requests on merged artifacts (CR-F051-01 to -03) are written with patches, mechanical test changes and rollback, as `AGENTS.md` requires.
- **E02-4 cost and rollback**: zero cost with reasons, a cost owner, and rollback by reverting the merge.
- **E02-5 simplicity**: the Simplicity check names the requirement and a simpler option for each addition.
- **E02-7 integration**: no new door, connector or direct call (NFR-INT-06: none). The drawer uses existing F-013 and F-014 doors, with a status table for 401, 403, 404, 429, 503 and the error body.
- **E02-8 and E02-9**: no business record is kept in the web app. Every component is in the F-011 region, in Australia.
- **E03 threat model**: STRIDE (T-51-01 to -15) and LINDDUN (P-51-01 to -07) each have a control and a pass or fail test. Server-side re-decision on command-bar entries (T-51-01, TS-20) is covered, as are the opinion-in-preview risk (T-51-05), over-asking fields (T-51-06), the single 404 body (T-51-07) and fail-closed logging (T-51-08). No secret, token or application-only permission reaches the browser. The session mark holds catalogue keys only and is cleared at sign-out (T-51-13). Residual risks name the limits of the mocks.
- **Consistency**: ids and spellings agree across plan, data model and contracts (tile keys, row keys, `factKey`, pinned groups, entry kinds). The greeting hours (A-07) and the 0 to 7 day pinned window (FR-007) match the spec. The Ask and capture-count registries match G2 condition 3 and the **Observed** state of the code (reserved places only, no switch in the header).
- **Human-owned files**: the run changed only `docs/architecture/architecture.md` (the intended §14 proposal) and files under `specs/` and `governance/packs/`. `AGENTS.md`, `CLAUDE.md` and `.github/` are untouched, and the agent-context update was skipped as instructed.
