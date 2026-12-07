# Independent review: plan gate

Pass: 1

Blocking findings: 10

Verdict: **not ready**. Followed `E02-architecture-plan-review.prompt.md`, `E03-security-threat-review.prompt.md` and the plan list of `prompts/author-self-check.md`. `spec.md` is unchanged since G2 (`a09a91dedfbf`), so there are no spec changes to list.

Paths below are relative to `specs/022-issues-positions-and-message/` unless they start with another folder.

## Blocking

- **B1. Interactions cannot be linked to issues** (`data-model.md` §1.4; FR-002, FR-004, FR-008): the plan says an interaction is linked by an `srih_link` row with `linkType` `interaction`. `link.schema.json` links a **person** to an artefact and requires `person`, `artefact`, `role` and `roleSource`. `x-artefact-tables` lists what the artefact end may be. The mock also refuses a link with no role (RS-04). No other relation between an interaction and an issue exists, and CR-F022-02 adds none. Linking, the issue page's interaction list and "raise an issue from an interaction" cannot be built. Fix: design the relation (a schema change with ADR, CR, mock rules, access rule for the relation row and seed), and carry it through the data model, contract and threat model.
- **B2. An Engager cannot create, edit, submit or discard a version** (`ADR-F022-05`; `data-model.md` §5; `docs/architecture/architecture.md` §15.4 S5): the plan decides these with F-006 `create` and `edit` on version rows. An Engager holds both only on `own` records, meaning `responsiblePerson` is the caller (`role-rights.ts`). `position-version.schema.json` has no `responsiblePerson`. So FR-010 fails for Engagers on their first create. The named approver is also held on the position, not the version, and CR-F022-01 D only adds `approver` to the fact fields. Fix: say that decisions on a version take owner, named approver and position status from the parent position, add that to CR-F022-01, and add an Engager case to the tests.
- **B3. The BFF contract is not valid YAML** (`contracts/issues-positions-bff.openapi.yaml` lines 1044 to 1046, `components.responses.Refused`): two lines of description text sit indented under the closed `headers: {...}` mapping. Found by reading; no parser was run in this review (permission not granted). Fixing it after approval would make G3 stale. Fix: move the two lines into `description`, then parse the file.
- **B4. The store rules do not protect approval** (`contracts/record-store-delta.md` §3 RS-21; `research.md` R-06; FR-016, FR-020, NFR-003, A-04):
  - On an In review version, RS-21 does not list `status`, `position`, `versionNumber`, `locked`, `audience` or the approval fields. A direct write can therefore discard it (FR-014 forbids this), pull it back to Draft, or move it to another position.
  - The move to `approved` only needs the position pointer in the same change set. It does not check that the caller is the named approver, that they are not an author, or that the version was In review. An author can approve their own draft.
  - Nothing protects the position row's `title`, `positionType`, `issue`, `currentApprovedVersion`, `status` or `approver` while no version is open.
  - A-04 requires the mock's copy of the own-draft rule. No RS rule has it.

  T-TAMPER-01 includes "connector direct", so it cannot pass as designed. Fix: state each allowed status transition with who may make it and which columns it may change; refuse everything else, on versions and on the position's approved facts. If approval must be a store action to do this, say so in ADR-F022-04. Add the threats to `threat-model.md`.
- **B5. An approver who is also an author cannot return** (`ADR-F022-05`: "Return uses action `approve`"; `data-model.md` §5 "Return … as approve"): the own-draft step refuses `approve` for every author. The spec says such an approver "may not approve it but may return it" (Edge Cases; FR-016), and the contract's `returnPositionVersion` says the same. Fix: give return its own condition that skips the own-draft step, and test it.
- **B6. A discarded never-approved position cannot get a new draft** (`data-model.md` §5 "Start new version"; contract `createPositionVersion`): both require the position to be `approved`. Story 4 sc. 9, FR-033 and P-04 let the owner start a new draft on a Discarded position, and T-DRF-08 expects it. Fix: allow `never-approved` with no open version, owner only, and define the starting content and number.
- **B7. What linking a position to an issue writes is not designed** (contract `linkToIssue` and `IssueCreate.links`; `data-model.md` §1.4; `ADR-F022-01`): "linking a position sets that position's issue" (FR-002). For an approved position, writing `issue` directly skips approval (FR-020, ADR-F022-01). Putting it in a Draft's `proposedIssue` means the issue page does not show the link until approval, and the reply and rights differ. Fix: state the behaviour for never-approved, approved, open Draft, In review and retired positions, with the reply and refusal for each.
- **B8. The blind discard cannot be offered correctly** (`contracts/record-store-delta.md` §2; `architecture.md` §15.4 S3; FR-034, Story 4 sc. 6 and 7): `openVersionState` gives `openStatus` only when the version is visible. The backend therefore cannot tell a hidden Draft from a hidden In review version, yet S3 offers discard for "Draft only". Also, `change_in_progress` carries no other field, and putting `discard-unseen` in `allowedActions` on a page read would reveal the draft before any blocked action. Fix: define what an S&E Lead with scope and clearance learns (discardable or not), and how the offer reaches the screen only after a block.
- **B9. Raising an issue from a meeting fails above a handful of people** (contract `createIssue`: change set of at most 10 writes, `links` at most 9, "more links are 400"): FR-008 requires the new issue to be linked to the interaction **and its people**. Prefill returns up to 100 people. Fix: write the links in several steps with a defined partial-failure result, or raise the limit; test an interaction with more than nine people.
- **B10. DEC-F022-01 item 2 asks you to confirm something the spec does not say** (`plan.md` "G2 carry-ins" item 2; `research.md` R-18 item 2): it says "only scope and sensitivity may change on the position" while a version is open. FR-022, FR-033, Story 5 sc. 3 and `data-model.md` §5 also let a user who can see the version change the review date and links (and the owner name the approver while Draft). Confirming the text as written would remove those rights. Fix: limit the sentence to title, type and issue against the version, and leave the other position changes as FR-033 gives them.

## Worth fixing

- `SCK-07` is already taken (`specs/019-assistant-connector-and-ai/data-model.md` line 134 and `source-check.ts`: "the access result wins"). An implementer could think the rule exists. Rename the new rule `SCK-08` everywhere.
- `plan.md` "Access design", `threat-model.md` and `privacy-assessment.md` say F-006 masks `stateOfPlay`, `body` and `returnComment` because they are `sensitive`. It masks only the fields named in `access.hiddenFields` (opinion fields and `issue.description`). Correct the text before the compliance owner relies on it for PA-1.
- `returnComment` stays on the version row after resubmit and approval, so anyone who can read the approved row in the store can read it (FR-017). It is also overwritten by the next return, while the access log holds no comment, so FR-038's "reason MUST be audited" rests on nothing stated. Say where the reason is kept for audit and clear or protect the field.
- RS-20 covers positions and versions only. Person links to a never-approved position stay readable to others, including on the change feed (FR-019, FR-035). Extend the rule to those link rows and add them to T-DRF-04.
- RS-21 "an update of a locked version is refused" must except the scope and sensitivity cascade (FR-020), or the real-store plug-in will block reclassification.
- Draft edits write only the version, so a never-approved position keeps its first `title`, `positionType` and `issue`. Say that cards, filters and search use the open version's values for its audience.
- RS search delta adds no search of `proposedTitle`, which FR-011 and R-10 require.
- `returnPositionVersion` on a never-approved position removes the approver's sight of it, yet the contract's only success reply is a full `PositionView`. Define that reply.
- `OpenVersionView` has no `returnedBy` or `returnedOn`, but UI-04 shows "Returned by …". `additionalProperties: false` would refuse them.
- Reason codes disagree: an In review content edit is `version_locked` in the contract and `data-model.md` §5, and `version_in_review` in `plan.md` carry-in 2. Also state whether a caller with no approve right gets 403 or 409 `not_named_approver`.
- State the order of checks: role right first, then the open-version block. Otherwise a view-only user learns of a hidden draft from `change_in_progress`. Apply the same limit inside `srih_PositionOpenVersionState`.
- `positionEvent` needs a change to `access-logging-steps.ts` (`withChangeLogged` builds `srih_detail` itself and names one record). It is in no CR.
- `plan.md` "Performance and reliability": viewer status, role and overdue filters are worked out per viewer. Say how they work with paging so that a filtered page is not short or empty while matches remain.
- DEC-F022-05: only the two bound actions are refused outside simulated mode. Draft reads and writes would still run in sandbox with no RS-20 or RS-21. Say so in R-22-01, or refuse the draft writes too.
- `ADR-F022-05` says the mock's copy follows by parity test; `record-store-delta.md` says the mock's role rights copy gains nothing, and the mock judges no actions. Say what T-CON-03 compares.

## Assumed and proposed defaults for the approver

| Item | Default | Reviewer note |
|---|---|---|
| Q7 | No route to a hidden never-approved Draft | No concern |
| Q8 | Nobody else may act when neither approver nor owner can | Also freezes classification (R-22-02); stated honestly |
| A-09 | A user who may update retires; final | No concern |
| DEC-F022-01 | Three pass-3 readings | Items 1 and 3 fine; item 2 is B10 |
| DEC-F022-03 | New 409 `refused` type | No concern |
| DEC-F022-07, PA-3 | Classes of the new fields | See the masking note above |
| DEC-F022-09 | Input limits | No concern |
| PA-1 | State of play is work information, not opinion | Compliance owner decides |

## Before approving

- The spec's governance flags require an E09 review before G3. It has not run, and neither have E04, E12, E13 or E14 (`plan.md` "Decisions and waivers"). This review covers E02 and E03 only.
- WVR-PERF-01 still has no record in `governance/decisions/`, as `plan.md` says.

## Checked and found sound

- `check_gate.py --gate G2` and `--baseline` pass (run in this review).
- The hashes checked against the G3 pack match: spec, plan, research, data model, quickstart, the four contract files, threat model, test strategy, privacy, cost, ring-fencing, NFR plan, change requests and the architecture document. ADR and `spec-changes.md` hashes were not checked.
- 25 operations in the contract, as stated.
- The Constitution Check lists P1 to P20, marks P5 as not run and P7, P8 and P12 as conditions.
- No new package, table, service, licence, Graph scope or direct call. Cost is stated as zero with reasons; rollback is stated.
- Keeping approved facts on the position and draft work on versions (ADR-F022-01), and approval as one change set with a fingerprint and submission number (ADR-F022-04), are sound choices once B4 and B7 are settled.
- Blind actions run as the signed-in user; no service identity gains a right.
- `docs/architecture/architecture.md` §15 has context, containers, boundaries and six sequences with failure paths. S1, S3 and S5 need updating with the fixes above.
- FR-001 to FR-038 and NFR-001 to NFR-004 each have a row in the requirement-to-design map and a named test. B1, B6, B7 and B9 are rows where the design behind the row does not work.
