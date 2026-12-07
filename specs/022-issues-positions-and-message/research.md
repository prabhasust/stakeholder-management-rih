# Research: Issues, positions and message library (F-022)

**Stage**: plan (Phase 0) | **Date**: 2026-12-08 | **Spec**: `spec.md` (G2-approved, `a09a91dedfbf`)

Labels: **Source** (approved artefact, with ID), **Observed** (checked in this checkout on 2026-12-08, path given),
**Decision** (a person's), **Proposal** (this plan's; approving G3 confirms it), **Assumption**, **[Confirm]** (a vendor
fact a person checks in sandbox before relying on it). The Technical Context of `plan.md` has no `NEEDS CLARIFICATION`
left; each row below closes one unknown.

## What exists today (Observed)

| Area | Fact | Where |
|---|---|---|
| Tables | `srih_issue`, `srih_position`, `srih_positionversion`, `srih_link` exist; all four schemas set `additionalProperties: false`; required fields are `x-required-on-create` | `packages/canonical-model/schemas/issue.schema.json`, `position.schema.json`, `position-version.schema.json`, `link.schema.json` |
| Issue | `issueType` enum `issue, opportunity, sensitivity, emerging-topic`; `status` free string ≤ 50 (no enum); `stateOfPlay`, `description` ≤ 4,000, `sensitive` | `issue.schema.json` |
| Position | `positionType` and `status` free strings ≤ 50 (no enum); `approver` uuid `general-personal`; `currentApprovedVersion`, `nextReviewDate`, `issue` | `position.schema.json` |
| Version | `versionNumber` 1–10,000, `body` ≤ 20,000 `sensitive`, `status` free string, `locked`, `submittedBy/On`, `approvedBy/On`; `x-scope-rule: child-of:srih_position` (versions follow the position's scope and sensitivity) | `position-version.schema.json` |
| Link | `person`, `artefact` (tables include `srih_issue`, `srih_position`), `role`, `roleSource`; `x-scope-rule: link-stricter` | `link.schema.json` |
| Access model | No draft-visibility rule anywhere. Own-draft refusal compares `RecordFacts.submittedBy` with the user (`isOwnDraft`). The approver's grant is `edit` on `in-review` (both position tables) and `approve` on `position-version`. The relationship owner may `create` any business record | `packages/access-model/decide-action.ts` L43, L64–67, L81; `role-rights.ts` L31–109 |
| Facts read | `FACT_FIELDS = scope, sensitivity, responsiblePerson, status, submittedBy, personType, verified` | `services/bff/src/access/record-facts.ts` L15 |
| Approve step | `approveRecord` decides and logs, and calls no store ("the approval workflow is F-022's") | `services/bff/src/access/access-changes.ts` L67–74 |
| Records mock | No draft, own-draft or approval rule. Search covers `srih_positionversions.srih_body` and returns the parent position | `mocks/record-store/search.ts` L23, L109–115 |
| Bound action precedent | F-006's scope change is a store action called as the user (`changeScopeAndSensitivity`; mock `scope-change.ts`) | `connectors/record-store/port.ts`; `mocks/record-store/scope-change.ts` |
| Change sets | `applyChangeSet` 2–10 writes, `$batch` with one atomicity group, `If-Match` per update | `connectors/record-store/record-store-connector.ts` L488–504 |
| Concurrency, retries | `If-Match` → 412 `conflict` (RS-11); saves retried only after `unavailable`/`throttled`; per-door `Idempotency-Key` replies kept 24 h in memory | `vendor-errors.ts` L24; `write-once.ts` L8; `services/bff/src/api/idempotent-replies.ts` |
| Body limit | Backend request bodies ≤ 4,000 characters | `services/bff/src/api/access-request-validation.ts` L15 |
| Generic doors | F-013 record doors serve `issue` and `position`, not `position-version` | `services/bff/src/records/record-door-fields.ts` L28–64 |
| Ask source check | SCK-06: a version is a source only while it is its position's `currentApprovedVersion`; no check of the position's status | `services/bff/src/assistant/source-check.ts` L50–89 |
| Register | Linked issue rows carry `title, status, modifiedOn` only | `services/bff/src/register/register-facts.ts` L53; `register/linked-records.ts`; `LinkedRecordsSection.tsx` |
| Navigation | `issues` (`/issues`) and `positions` (`/positions`) items exist, `built: false` | `packages/navigation-catalogue/navigation-catalogue.ts` L84–85 |
| Review period | Setting row `review.months.position` = `"3"` | `data/synthetic/hub-records.ts` L227 |
| Seed | 6 placeholder issues (`open`), 6 positions (`policy`, `draft`), 6 draft versions 1 and one version 2 submitted by a seeded approver (own-draft case), 101 bulk issues; no link to an issue or position; no approved version | `data/synthetic/hub-records.ts` L319–436 |
| Pack | `packVersion` 2.10.0; 43 seeded hub users, two SRIH Approvers (network, sensitive and restricted) | `data/synthetic/config/pack.json`; `generated/seeded-hub-users.json` |
| Scenario engine | `user.action` registry has `lodge-submission`, `direct-call`, `test-action`; no showcase file, no step 7 | `mocks/scenario-engine/user-actions.ts` L11–15 |
| Safety | No automated SYN-SAF-04 (unpublished decision) check | `data/synthetic/validate-safety.ts` |
| Toolchain | Node 24.18.0, npm 11.16.0, TypeScript 5.9.3, React 19.3.1, Vite 7.3.8, Vitest 4.0.15, Playwright 1.65.1, ESLint 9.39.1, tsx 4.20.6 | `package.json`, `.nvmrc` |

## Decisions

### R-01 Where draft privacy is enforced
- **Decision (Proposal, ADR-F022-02)**: in the record store, as the signed-in user, and again in the backend. Each
  open version and each never-approved position carries an **audience** (hub user ids: owner, authors, and the named
  approver while In review). The store returns such a row only to its audience (records mock rule **RS-20**); in
  Dataverse the same audience becomes an access team on the row **[Confirm]**. F-006's `decideAction` gains a
  `draft_audience` step as the second check.
- **Rationale**: FR-035 requires privacy on routes that already exist (generic reads, search, change feed, export,
  Ask). Those reach the store through F-006's reads as the user; a rule only in new doors would miss them. P7: one rule
  on every surface; P6: reads as the user.
- **Alternatives**: a filter in each new door only (misses FR-035 routes); a separate drafts table (a second definition
  of a version, and the generic routes would still need a rule; P3).

### R-02 Keeping draft work unobservable (FR-035)
- **Decision (Proposal, ADR-F022-01)**: draft work writes only version rows (and, for a never-approved position, the
  position row, which only its audience can see). The position row of an approved position changes only for
  approval, retirement and position-level edits (review date, links, owner, scope, sensitivity, approver). The stored
  position `title`, `positionType` and `issue` are always the **approved** ones; a Draft proposes new ones in
  `proposedTitle`, `proposedType`, `proposedIssue`, copied to the position on approval.
- **Rationale**: a user outside the audience must see no change to the position's details or change history while a
  version is made, changed or discarded.
- **Alternative**: an "open version" pointer on the position (visible to everyone; breaks FR-035).

### R-03 Blind actions: "is there a change in progress?" and the S&E Lead's discard
- **Decision (Proposal, ADR-F022-03)**: two store actions bound to `srih_position`, called **as the user**, as F-006's
  scope change already is: `srih_PositionOpenVersionState` (answers only `{open: boolean, visibleToCaller: boolean,
  openStatus?}`; `openStatus` only when visible) and `srih_DiscardOpenDraft` (S&E Lead with the position's scope and
  clearance; marks the open **Draft** Discarded and returns no text). Mock rule **RS-22**. A position update by a user
  outside the audience of an open version is refused by the store too (**RS-23**).
- **Rationale**: P6 says business records are read and written as the user, so no service identity may discard. The
  user cannot read the hidden Draft, so the action must run in the store. The pattern already exists (P3 reuse).
- **[Confirm]**: Dataverse custom API with a synchronous plug-in that checks the caller (architect, before sandbox;
  DEC-F022-05).
- **Alternatives**: a service identity with update rights on versions (breaks P6); show the S&E Lead the draft
  (breaks BRU-03).

### R-04 Approval in one step, against exactly the submitted content
- **Decision (Proposal, ADR-F022-04)**: on submit the backend stores `submittedFingerprint` = SHA-256 of the canonical
  JSON `{wording, title, type, issue}` of the version, and a `submissionNumber` that counts the version's submissions.
  Approve carries the `submissionNumber` the approver saw. The backend re-computes the fingerprint from the stored row
  read as the approver; any difference or an older `submissionNumber` is refused (409 `content_changed` or
  `stale_submission`), logged, and nothing changes. The approval is one `applyChangeSet`: update the version (status
  `approved`, `locked`, `approvedBy`, `approvedOn`, audience cleared) with `If-Match`, and update the position
  (`currentApprovedVersion`, `status` `approved`, the approved title, type and issue, `nextReviewDate`, audience
  cleared) with `If-Match`. All or nothing (F-014 ADR-F014-02 pattern, reused).
- **Rationale**: FR-016, FR-017, Story 3 sc. 15, sc. 10, IT-121.
- **Alternatives**: two separate writes (half an approval possible); comparing only `modifiedOn` (misses a change that
  restores the same time).

### R-05 Version numbers without gaps
- **Decision (Proposal)**: a version is created with `versionNumber` = (approved versions of the position) + 1. With
  at most one open version (P-01) this is the number it gets on approval (FR-017 "an open version shows the number it
  will get"). A Discarded version keeps its number but uses none up: the next version takes the same number. Unique
  only among approved versions of a position (checked by the backend and mock rule **RS-24**).
- **Alternatives**: a counter on the position (changes the position row when a draft is made; R-02).

### R-06 Locked and in-review content cannot change by any route
- **Decision (Proposal, ADR-F022-04)**: mock rule **RS-21** refuses any update of a version whose status is `approved`
  or `in-review`, except the backend's transitions (approve, return, owner's return) which change only status and
  decision fields, never `body`, `proposed*`, `authors` or the submission record; a version with `locked: true` refuses
  every update. The backend refuses first (FR-020). Every role and each listed service identity is tried in the tamper
  test (NFR-003). In Dataverse the same rule is the synchronous plug-in of R-03 **[Confirm]**.
- **Rationale**: NFR-SEC-D06 tamper test by each role; FR-020.

### R-07 Changes to F-006 rights
- **Decision (Proposal, ADR-F022-05; CR-F022-01)**: (a) `RecordFacts` gains `authors`, `audience`, `namedApprover`,
  `positionStatus`; the own-draft refusal bars every author. (b) The approver's `edit` on `in-review` is removed;
  `approve` on `position-version` holds only for the named approver who is not an author. Return uses action `approve`
  (a decision); submit, edit, discard and retire use `edit`. (c) The relationship owner's `create` excludes
  `srih_position` and `srih_positionversion`. (d) A `draft_audience` step after `canSee`. (e) An `open_version_hidden`
  refusal for changes by a user outside the audience.
- **Rationale**: FR-016, FR-033 and spec "Changes to earlier features" items 1 to 4 say the plan must raise them.

### R-08 Approver eligibility
- **Decision (Proposal)**: eligible = holds SRIH Approver, holds the position's scope and is cleared to its
  sensitivity, and is not the caller (FR-013). Worked out from F-009's confirmed membership (`groupsOfNamedUser`,
  reused from F-014) and F-006's `accessOf` and `canSee`. Checked when naming, when submitting, and when approving or
  returning; the owner's return (FR-038) is allowed only when the check fails.
- **Rationale**: FR-013, FR-015, FR-016, FR-038; P3 reuse.

### R-09 Approval events for audit and F-032
- **Decision (Proposal)**: no new table. Each transition writes (1) the decision fields on the version row (`submitted*`,
  `approved*`, `returned*`, `discarded*`) and on the position (`retired*`), and (2) one access-log entry through F-006's
  existing create-only writer (`withChangeLogged`) with a new detail key `positionEvent` (`submitted`, `approved`,
  `returned`, `returned_to_draft`, `discarded`, `retired`, `approver_changed`) and no wording. F-032 reads these entries
  for its notifications (FS-NOT-02, 03); how it reads them is F-032's design.
- **Alternatives**: a new `srih_approvalevent` table (schema change with no requirement it alone meets; P3).

### R-10 Search
- **Decision (Proposal)**: issue search over `title` and `stateOfPlay` (FR-005); library search over the position's
  stored (approved) title, the current approved version's `body`, and, for the audience, the open version's proposed
  title and `body` (FR-011). The records mock's search over `srih_positionversions.srih_body` is limited by RS-20 and by
  a new search rule: only current approved or audience-visible open versions are searched (earlier approved and
  discarded wording is not; P-05). Keyword only; meaning search is F-028's (NFR-DAT-10).

### R-11 Role filter
- **Decision (Proposal)**: the issue list and library filter `stakeholderRole` and `clientRole` (role ids; FS-DM-05
  sides) over the links the viewer may open (FR-005, FR-011). The role lens of the shell is F-015's (A-08). No shared
  role filter exists yet (**Observed**); this plan names `services/bff/src/links/roles-of-links.ts` as the shared
  helper F-015 may reuse.

### R-12 Body limit for wording
- **Decision (Proposal; CR-F022-01 part F)**: the two version content routes accept bodies up to 24,000 characters
  (wording ≤ 20,000 plus fields); every other route keeps 4,000. The limit is checked before the token step as today.

### R-13 State of play on record pages (FR-006)
- **Decision (Proposal; CR-F022-05)**: F-014's linked issue rows gain `issueType` and `stateOfPlay` (read as the user;
  `stateOfPlay` is `sensitive` and masked like any field F-006 masks). F-014's contract `LinkedRecord` gains the two
  optional properties (issues only). No new door.

### R-14 Ask pane source rule (FR-035)
- **Decision (Proposal; CR-F022-04)**: F-028's source check gains **SCK-07**: a position, or a version of one, is a
  source only if the position's status is `approved` (not `never-approved`, not `retired`) and, for a version, it is
  the current approved version. The assistant mock's seed rules follow. `services/bff/src/positions/wording-to-use.ts`
  is the one function later features (F-030) call for "the wording to use".

### R-15 Showcase step 7 (FR-027)
- **Decision (Proposal; CR-F022-07)**: register three `user.action` actions in the scenario engine:
  `return-position-version`, `submit-position-version`, `approve-position-version`; each calls the new doors through
  the started backend as the seeded persona. Scenario file `tests/scenarios/showcase/step-7-position-approval.yaml`.

### R-16 Synthetic pack
- **Decision (Proposal; CR-F022-08)**: new generator module `data/synthetic/message-library-items.ts` with
  `config/message-library-plan.json`; answer key `answer-key/message-library-answer-key.json` written, with its log,
  before the items (as F-014); content written by the coding agent under WVR-002 and listed in the writing audit; a new
  safety rule **SAF-F022-01** (position wording that names a decision, price or date carries a hypothetical marker
  phrase from the plan's list; numbers with `$` or `%` must be in such a sentence); pack version: the next free minor
  at rebase (2.11.0 if free; DEC-F022-02). The placeholder positions move to type `position-statement` and status
  `never-approved` (A-07; the tests that read them are listed in `data-model.md` §8).

### R-17 Speed checks
- **Decision (owner, 7 Dec 2026, WVR-PERF-01; record pending)**: quick checks only in this feature (one timed load of
  each new page and each search over the Local pack); repeated-load and load runs in the one end-to-end pass before
  F-036.

### R-18 Spec gate pass 3 "worth fixing" items (carried to plan by the G2 note)
`spec.md` is G2-approved and is not edited at this stage. The plan applies the reading below; the product owner
confirms at G3 (DEC-F022-01).

1. **Q8 effects**: while a version is In review and neither the approver nor the owner can act, nobody can change the
   position's scope or sensitivity (FR-033), except an author who can see the version and holds the update right.
   The approved wording stays in use with its classification. The plan builds exactly that and states it in the UI
   message list (no extra right is added).
2. **Story 3 sc. 18**: with an open version, a change of title, type or issue goes into the open **Draft** (owner or
   author only) and is refused while the version is In review; only scope and sensitivity may change on the position
   while a version is open, and only by a user who can see it.
3. **"Every version Discarded"**: a never-approved position whose **every** version is Discarded shows Discarded; its
   owner and the authors of **any** of its versions still find it (its audience keeps them).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/022-issues-positions-and-message/spec.md` | G2-approved | `a09a91dedfbf` |
| `specs/022-issues-positions-and-message/reviews/spec-review.md` | pass 3 | `cb012409bebd` |
| `.specify/memory/constitution.md` | 1.4.0 | `973481983343` |
| `governance/standards/integration-architecture-standard.md` | 2.7.0 | `7b5197993ef7` |
| `governance/standards/technology-radar.yaml` | 2.7.0 | `9f509be5d13a` |
| `package.json` (observed) | merged | `98ef4c10c8d3` |
| Code paths in the table above | observed 2026-12-08 | not hashed (read only) |
