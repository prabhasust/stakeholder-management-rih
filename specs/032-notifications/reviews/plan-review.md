# Independent review: plan gate

Blocking findings: 0

Pass: 2. I read the pass 1 review and `review/plan-feedback-1.md`, then checked each earlier finding and what the fixes changed. I relied on the G0 to G2 records. I did not run the G3 check, since G3 is the gate under review. Verdict: **Ready for the person to decide.** Nothing blocks approval.

## Spec changes since G2 (first item)
None. `spec.md` was not modified (`git status`), and the G3 pack still cites `38f05b030ac2…`, the hash from pass 1.

## Pass 1 findings

| Earlier finding | Status | Evidence |
|---|---|---|
| Blocking: OI-F032-SVC-TEAMS open, SYS-003 `acts_as` lacked the service use | **Fixed** | **Observed**: `integration-catalogue.yaml` line 81 now lists "the notification job's send (F-032 FR-043)", from commit `19ea4778`. The text says hub users only, content-free, only where stored "Teams allowed" is yes, never a restricted or ring-fenced record, nothing read from Teams. `CON-04.md` "Acts as", `teams-activity-graph.openapi.yaml` and `plan.md` line 25 cite it and add nothing beyond it. `open-items.md` marks the item CLOSED. |
| RS-47 and RR-02: a user could create rows with any `recipient`, `record` or `teamsAllowed` | **Fixed** | `data-model.md` RS-47 now has four create conditions: `raisedBy` is the caller, `teamsState` is `pending`, the caller may open `record`, and `recipient` is named by the record. `teamsAllowed` is worked out with `teamsAllowedFor` and a supplied value is refused. `threat-model.md` adds S-06 and S-07, and `test-strategy.md` adds T-RULE-06 to T-RULE-08 for them. |
| Retention not closed | **Fixed** | OI-F032-RETENTION is added (compliance owner, before sandbox) in `open-items.md`, `plan.md` and `privacy-assessment.md` (PA-01). The 30-day setting hides entries and nothing is deleted. RS-47 has no delete and T-RULE-09 tests it. `cost-model.md` says it is sized for no deletion. `CON-04.md` ties sandbox to RETENTION. |
| P10 and DEC-F032-17 (RS-50 only reachable through a seam) | **Fixed** | DEC-F032-17 is marked accepted, with the hand-over to F-049 and T-HOOK-02 written by F-049. |
| P5: Spectral not run | **Fixed** | T-CTR-00 is the first task. Spectral stays a G5 entry condition in the G4 pack. It is still `NOT RUN`, which is honest. |
| P3 wording | **Fixed** | "PASS at plan"; "reviewed by E06" no longer appears in the feature folder. |
| "Five backend doors" wording | **Mostly fixed** | `plan.md` line 46 says "six operations on five paths". One leftover is under Worth fixing. |
| OI-03 on the G5 list | **Fixed** | `CON-04.md` keeps sandbox blocked on OI-03. |

## Blocking
None.

## Worth fixing
- `plan.md` line 476 (Simplicity table): "Five doors and two screens". Every other place now says "six operations on five paths". Use that wording, or say "five paths". This does not change what gets built.

## Assumed defaults for the approver

| Item | Default applied | Note |
|---|---|---|
| DEC-F032-09 | `notification.ringFencedScopes` = `["retail-facing"]`; an unreadable setting means every scope | Fail-closed interim. The compliance owner confirms before G5. |
| DEC-F032-11 | List window 30 days, count read limit 200; hides, never deletes | Store retention is OI-F032-RETENTION. |
| OI-F032-RETENTION | Hide after 30 days, delete nothing | Compliance owner decides before sandbox. |
| OI-F032-RACE | One-call window of at most 30,000 ms, content-free message | The security lead decides before G5. |
| DEC-F032-13 | Pack 2.31.0 → 2.32.0, re-read the base first | The first data task handles merge order. |
| OI-F032-SVC-OUTBOX, OI-F032-CONSULTED | Catalogue wording drafted; the job is refused until listed | Due at G4. |

## Checked and found sound
- **Observed**: the SHA-256 of `plan.md`, `research.md`, `data-model.md`, `threat-model.md`, `privacy-assessment.md`, `test-strategy.md` and `cost-model.md` match the hashes in `G3-pack.md`.
- The Teams send text matches the catalogue entry word for word. The contract and `CON-04.md` name no scope string, and the permission register gap (OI-01) is still stated.
- The new RS-47 rule fails closed: any failing condition refuses the row and nothing is written. The threat rows each have a control, test, pass and fail line.
- The pass 1 sound items still hold. Requirements map to design and tests, the 21-principle constitution check is stated, the contracts have error responses and `additionalProperties: false`, and the single decision point for the reclassification race is unchanged.
- No human-owned file was changed by the run. `git status` shows only `specs/032-notifications/**` and the G3 pack. The catalogue change came in through the base merge.
- No credential-like test values found in `test-strategy.md` or `contracts/` (grep for bearer, password and token assignments returned nothing).
