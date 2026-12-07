# Independent review: plan gate

Pass: 2

Blocking findings: 1

Verdict: **not ready**, for one new finding. The ten earlier blocking findings are fixed in the design text. `spec.md` is unchanged since G2 (`a09a91dedfbf`), so there are no spec changes to list. Followed `E02-architecture-plan-review.prompt.md`, `E03-security-threat-review.prompt.md` and the plan list of `prompts/author-self-check.md`.

Paths below are relative to `specs/022-issues-positions-and-message/` unless they start with another folder.

## Blocking

- **B11. The audit and `return` design does not fit F-006's published schemas, and no change request covers them** (`data-model.md` §1.7; `architecture/change-requests.md` CR-F022-01 B and I; `contracts/record-store-delta.md` §2 to §4; FR-024, FR-037):
  - `positionEvent` is a new key in the access log's `detail`. The key list is closed: `packages/canonical-model/schemas/access-log-entry.schema.json` (`detail.pattern`), `specs/006-access-model/contracts/access-bff.openapi.yaml` line 524, and `specs/006-access-model/data-model.md` line 155 ("no other key"). F-019 needed its own change request to add `aiOutcome`. The store's create schema has no pattern, so the mock would accept the entry, and the compliance reviewer's access-log reply would then break its contract.
  - The log's `action` list has no submit, return, discard, retire or name-approver value, and the plan never says which value each store action writes.
  - The new access-model action `return` is not in F-006's `Action` schema (`access-bff.openapi.yaml`, `enum: [view, create, edit, approve, export, delete]`, used by the my-access reply with `maxItems: 6`). `packages/access-model/areas.ts` and the `LOG_ACTION` map in `access-logging-steps.ts` list the same six. CR-F022-01 names that contract for `Problem` only.
  - "All three actions log every call" includes `srih_PositionOpenVersionState`, which runs before position writes. No `positionEvent` value fits it, and T-AUDIT-01 expects one entry per action.

  Fix: add to CR-F022-01 the `detail` key in the three places above; give a table of store call → `action`, `outcome` and `positionEvent`, including refusals and which side writes each; say whether `return` joins the published `Action` list (and `areas.ts`) or stays internal, and what it logs as; say what the state check writes. Add `access-log-entry.schema.json` and `areas.ts` to the project structure.

## Worth fixing

- `contracts/record-store-delta.md` §4 and CR-F022-03: the refusal outside simulated mode lifts "until RS-20 and RS-21 exist in the real store". Approval and the author bar are RS-22, the change block is RS-23 and one-open-version is RS-24. Name RS-20 to RS-24 and RS-26 as the condition (RS-25 is already named for its table).

## Earlier findings

| Finding | Result |
|---|---|
| B1 interaction to issue relation | Fixed (ADR-F022-06, CR-F022-11, RS-25, T-REL-01) |
| B2 Engager rights on versions | Fixed (CR-F022-01 H, T-ENG-01) |
| B3 contract YAML | Fixed by reading. **Parse still not run**: refused permission in this review too |
| B4 store rules protect approval | Fixed (`data-model.md` §2.1, §2.2; RS-21, RS-22; threats T4 to T7) |
| B5 author-approver may return | Fixed (action `return`); its schema effect is in B11 |
| B6 new draft after discard | Fixed; see DEC-F022-13 below |
| B7 linking a position | Fixed (`data-model.md` §5.1, T-ISS-09) |
| B8 blind discard | Fixed (`discardPossible`, T-DRF-07) |
| B9 large meeting | Fixed (several change sets, `notLinked`, T-ISS-06, T-ISS-08) |
| B10 DEC-F022-01 item 2 | Fixed |
| Worth fixing: SCK-08, masking text, `returnComment`, links of never-approved positions, cascade exception, card values, `proposedTitle` search, return reply, `returnedBy/On`, reason codes, order of checks, paging, refusal outside simulated mode, T-CON-03 | Fixed. Card values differ from the feedback for approved positions, with a sound reason given (`data-model.md` §3) |
| Worth fixing: `access-logging-steps.ts` in a change request | Added; incomplete, see B11 |

## Assumed and open defaults for the approver

| Item | Default | Reviewer note |
|---|---|---|
| Q7 | No route to a hidden never-approved Draft | No concern |
| Q8, R-22-02 | Nobody else may act; classification stays frozen | Stated honestly |
| A-09 | A user who may update retires; final | No concern |
| DEC-F022-01 | Three pass-3 readings | No concern |
| DEC-F022-03, -07, -09 | `refused` type; field classes; limits | No concern |
| DEC-F022-11 | A Relationship Owner cannot retry a partial link | No right is added |
| DEC-F022-13 | A restarted draft copies discarded content, numbered 1 | **Decide this explicitly.** The owner and earlier authors see discarded wording again, and FR-019 says a Discarded version is seen by no one (the old row stays hidden). The narrower option is a blank draft |
| DEC-F022-12, PA-4 | Nobody reads return reason records | Restrictive interim |
| PA-1 | State of play is `sensitive`, not masked | Compliance owner decides |

## Before approving

- **Parse the contract.** Plan feedback 1 (B3) asks for it, and the G3 pack is marked "Needs input" for it. The command is in the pack §7.
- **E09 has not run**, and the spec requires it before G3. E04, E12, E13 and E14 have not run either. This review covers E02 and E03 only.
- **Who may approve:** `governance/decisions/agent-delegation.yaml` does not name F-022, and it does not delegate changes to security controls or data handling. This plan makes both, so G3 needs the product owner.
- WVR-PERF-01 still has no record in `governance/decisions/`.

## Checked and found sound

- `check_gate.py --gate G2` and `--baseline` pass, and `check_residency.py` passes with 0 region problems (run in this review).
- Ten G3 pack hashes were compared and match: plan, data model, research, the BFF contract, the store delta, threat model, test strategy, change requests, ADR-F022-06 and the architecture document.
- Putting every state change in a store action, called as the user, closes the direct-write routes found in pass 1.
- The two new tables have rules, access limits, ADR options, change request, tests and rollback. No new package, service, licence, Graph scope or direct call.
- Draft privacy, the blind discard and the order of checks have matching threats and refusal tests.
- `docs/architecture/architecture.md` §15 reflects the new design, with sequences S7 and S8 and their failure paths.
- The only branch commit touching a human-owned file checked here (`f0d00dc`, delegation record) is attributed to the product owner.
