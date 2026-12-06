# CR-F013-02 — F-006 access contract: door kind on the scope-change door, and two problem types

**Ready for review.** Change request on F-006's merged contract `specs/006-access-model/contracts/access-bff.openapi.yaml`,
raised by F-013. **Accepted at G3** by the product owner acting as the F-006 owner under WVR-001
(`governance/approvals/013-record-screens-framework/G3.yaml`, 2026-12-04, blocking items 1 and 3 and worth-fixing
item 5). Additive only.

**Numbering (Assumption)**: the G3 record calls the door-kind change "CR-F013-01" (item 1) and the problem-type change
"CR-F013-02" (item 3). CR-F013-01 already names the F-005 record store change (DEC-F013-04). Both F-006 changes touch
the same file and have the same owner, so they are held here as one change request, CR-F013-02, in two parts. The
approver confirms this numbering at G4.

## Part A — `x-srih-door-kind: write` on the scope-change door (G3 item 1, option a)

| Today (Observed) | Change |
|---|---|
| `POST /api/v1/records/{table}/{id}/scope-change` (`changeRecordScopeAndSensitivity`) has no `x-srih-door-kind`; its path starts `/api/v1/records`, so the convention check (TS-22) reaches it | add `x-srih-door-kind: write` to the operation. Nothing else in the operation changes |

The convention check applies RDC-01, RDC-03 to RDC-10 and RDC-12 to this operation (G3 item 1). RDC-02 (list paging)
and RDC-11 (probe tag for read doors) do not apply to a single-record write. If the check finds a gap in the merged
operation, that gap is reported, not hidden; SC-010 stays "0 findings for every served record door". F-006's tests
pass unchanged.

## Part B — `identity_unavailable` and `outcome_unknown` in the `Problem` type list (G3 items 3 and 5)

| Today (Observed) | Change |
|---|---|
| `Problem.type` enum lists nine types; the backend also sends `urn:srih:problem:identity_unavailable` (503) when the identity service is down (`services/bff/src/api/problem.ts`), which breaks the declared contract | add `urn:srih:problem:identity_unavailable` to the enum |
| `outcome_unknown` is sent with type `unavailable` and recognised only by its title (`problem.ts`, F-006 T077) | add `urn:srih:problem:outcome_unknown` to the enum; `problem.ts` sends it with its own type (status 503, same title and detail). The web app recognises it by type, never by title (G3 item 5) |

No existing test asserts the type of the outcome-unknown reply (Observed: no test file names `outcome_unknown`). The
backend's retry list (`server.ts` `RETRY_PROBLEMS`) already holds `outcome_unknown` by kind and is unchanged.

## Effect on F-013 documents

`data-model.md` §4, `record-door-conventions.md` RDC-07 and the `outcome_unknown` row, `records-bff.openapi.yaml`
`Unavailable` response, `research.md` R-10 and `plan.md` (OI-F013-03 closed by this CR) are made to agree with it.

## Tests (in F-013's tasks, test first)

- The convention check reads F-006's contract and finds `changeRecordScopeAndSensitivity` with
  `x-srih-door-kind: write`, checked against RDC-01, RDC-03 to RDC-10 and RDC-12 (TS-22).
- Each read door, with the identity mock down, replies 503 with type `urn:srih:problem:identity_unavailable`, and the
  reply validates against the contract (TS-23).
- A reply of type `urn:srih:problem:outcome_unknown` validates against the contract, and the web save message for
  it is "The hub could not confirm the change." even when the title text is changed; the test fails if the type
  mapping breaks (TS-38).
- F-006's suites pass unchanged.

## Rollback

Revert the commits of this CR. F-006's contract returns to nine types; the read doors' identity outage reply is then
outside the declared contract again, and the web falls back to the generic save failure message for an unknown
outcome. No stored data changes.
