# Research — F-026 Accountability view

**Ready for review.** Phase 0 of the plan. Each entry gives the decision, why, and what else was considered. Facts
read in this session are marked **Observed**; reasoning is marked **Inferred**. Nothing here is left as
`NEEDS CLARIFICATION`; what a person still decides is a named `DEC-F026-…` row in `plan.md` with an owner and a gate.

## R-01 — Where the view is worked out: three read doors in the backend-for-frontend

- **Decision**: one contract, `contracts/accountability-bff.openapi.yaml`, with three read operations served by
  `services/bff`: `listAccountabilityItems` (the list and the board's table), `getAccountabilityBoard` (the four
  columns) and `listAccountabilityOwners` (the owner filter's choices). They read the existing issue, commitment, risk,
  link, person and organisation tables through F-006's read sequence as the signed-in user (ADR-F026-01). Nothing is
  stored; every row, column, total and choice is worked out per request.
- **Why**: FR-001 needs three tables on one screen with one access rule (FR-010). F-021's and F-023's doors each read
  one table, and F-013's generic record doors read one table and have no owner grouping, columns or cross-table status
  rule (**Observed** `services/bff/src/api/record-doors.ts`). A view in the web app that calls three registers would
  add three round trips and leave totals and filter values to the browser, which FR-010 forbids (counts only over
  records the user may open, worked out by the service).
- **Alternatives**: (a) web app joins F-021's, F-023's and F-013's replies: totals, owner choices and the role filter
  across three tables would be worked out in the browser, and an unbounded number of calls (rejected); (b) a store view
  or table that holds the joined rows: a schema change, a second copy of records (P20) and a new ADR at F-005
  (rejected, A-05); (c) Power BI (SYS-008): the spec names it for F-027 only (rejected).

## R-02 — One definition of open, closed, overdue, due soon and the board column

- **Decision**: a new BFF module `services/bff/src/accountability/accountability-rules.ts` gives, for any item, `open`,
  `dueState` and `boardColumn`:
  - **Commitment**: `isOpenStatus`, `dueState` and `boardColumn` from `packages/commitment-rules` (F-021 FR-012, FR-019,
    **reused, not copied**). F-021's column `done` is shown as F-026's column `closed` (Q2); `null` (Cancelled) stays
    `null`.
  - **Risk**: open when the stored status is `open`, closed when `closed` (F-023 FR-006; F-023 contract `RiskStatus`
    enum `[open, closed]`, **Observed**). Column `open` or `closed`. `dueState` is always `none` (Q4).
  - **Issue**: closed when the stored status is exactly `closed`, open otherwise (Q1). Column `open` or `closed`.
    `dueState` is always `none`. This one rule lives alone in `services/bff/src/accountability/issue-state.ts`, so F-022
    replaces one function and nothing else changes (FR-002 last sentence).
- **Why**: constitution P3 (one definition). F-021 FR-012 says other features MUST use its overdue rule.
- **Alternatives**: a new shared package `packages/accountability-rules`: only the backend needs the rules (the web
  shows what the backend returns), so a package adds a folder for no second user (rejected under the simplicity check).

## R-03 — The status filter against the board and the table (G2 record, "worth fixing" 1 to 4)

The G2 record asks the plan to state one rule for each point. **Decision** (DEC-F026-01, product owner):

1. **Two meanings of "Open"**. "Open" as a **state** (FR-002) means "not closed": Open and In progress commitments,
   Open risks and issues not closed, overdue ones included. "Open" as a **column** and as a **status filter value**
   means the board's Open column only. The screen never uses the bare word for the state: the default is worded
   "All open items" (UI contract). The contract spells the state `all-open` and the column `open`.
2. **Status filter values** (`status` parameter, one value at a time):
   - `all-open` (default): every open item (FR-002), in any column except Closed.
   - `open`, `in-progress`, `overdue`: exactly the items of that board column. `in-progress` matches commitments only;
     `overdue` matches commitments only (Q4).
   - `due-soon`: open commitments due today to 7 days after today (FR-003). They sit in the Open or In progress column.
   - `closed`: every closed item, Cancelled commitments included.
   - `all`: open and closed items ("Include closed items").
3. **Cancelled**: listed in the list layout when the filter is `closed` or `all`; **never on the board or in the
   board's table** (F-021 FR-019, Q2). The UI contract says so in words under the board.
4. **The board under each filter**: the board applies the same filter as the list (Story 3 sc. 3). Under the default
   `all-open`, the Closed column is shown with no cards and the sentence "Closed items are not included." with the
   action "Include closed items" (sets `all`). Its heading says "0 items". With `all` or `closed` it is filled.
5. **"Show all <n> in the table"** opens the board's table (`arrange=column`) for that column. `column` replaces
   `status` only when `status` is `all-open`; with any other `status` both apply. The link sends the board's `status`
   and the column, so the n shown always equals the rows opened (FR-009, Story 3 sc. 3). The Closed column under
   `all-open` is empty and has no link; after "Include closed items" the link carries `status=all`. (G2 "worth fixing"
   4; G3 review blocking point.)
- **Why**: one parameter, one rule per value, each value a set the answer key can list. Reuses F-021's `column` parameter (P3); unlike F-021 it keeps
  `status` unless `status` is the default.
- **Alternatives**: a separate `includeClosed` switch beside `status` (two parameters that can contradict each other:
  rejected); a Closed column filled by default (the board would then not apply the list's default filter, against
  Story 3 sc. 3: rejected).

## R-04 — Two layouts and "Show as table"

- **Decision**: the list layout (`arrange=owner`, default) is grouped by owner (FR-004). The board's table
  (`arrange=column`) lists the board's cards in board order: column by column (Open, In progress, Overdue, Closed), each
  in column order, under one heading per column. "Show as table" on the board opens `arrange=column` with the same
  filters, so it shows "the same items in the same order" (Story 3 sc. 3, FR-007). FR-009's link opens
  `arrange=column&column=<id>` with the board's `status`. UI addresses map to the contract: `view=list` is
  `arrange=owner`, `view=board` calls the board door, `view=table&column=<id>` is `arrange=column&column=<id>`.
- **Why**: the list must be grouped by owner (FR-004) and the board's table must keep the board's order (FR-007). One
  door with an `arrange` parameter serves both and keeps one filter rule.
- **Alternatives**: "Show as table" opens the owner list: the order would differ from the board (rejected).

## R-05 — Order

- **Decision** (P-01 confirmed at G2, detail here, DEC-F026-04):
  - Owner groups: by owner display name, case-insensitive (`Intl.Collator("en-AU", {sensitivity: "base"})`), then
    hub user id. Items with no responsible person go in a last group "No owner" (**Proposal**; no schema requires the
    field, **Observed** `common.schema.json`).
  - Within a group: overdue (due date ascending), then due soon (due date ascending), then the rest: items with a due
    date by due date ascending, then items with no due date by title. Ties: title, then item type (issue, commitment,
    risk), then id.
  - A board column and the board's table: due date ascending, items with no due date after them by title; ties as
    above. The Closed column uses the same rule (F-021 orders Done by close date; F-026 holds three types, only one of
    which has a close date, so one rule serves all three).
- **Why**: deterministic, so the answer key can list order; uses only fields every type has.

## R-06 — Stakeholder filter

- **Decision**: `stakeholder` (uuid) with `stakeholderKind` (`person` or `organisation`), both or neither.
  - The stakeholder is read as the user (`readOne` on `person` or `organisation`). Hidden and unknown are the same:
    the filter is dropped, `droppedFilters` counts it, and the rest still apply (FR-006).
  - Person: the person's links read as the user (`listIn("link", "person", [id])`), giving artefact ids.
  - Organisation: F-014's `rollUpOf` (its own people and its visible units' people, at most 300; **Observed**
    `services/bff/src/register/roll-up.ts`), then their links, 100 people a call. An item linked to two of them is
    listed once.
  - The three tables are then read by `whereIn id` over those artefact ids, 100 a call, instead of a full read.
- **Why**: reuses F-014's organisation rule (FR-005 "as F-014 FR-003 and FR-004 list them"). Reading by id after the
  links keeps the store calls bounded.
- **Limit carried**: `rollUpOf` needs the hierarchy query, which the store has in simulated mode only (**Observed**,
  comment in `roll-up.ts`); outside it the organisation filter answers 503, as F-014's organisation page does.
  OI-F026-04 (sandbox).
- **Alternatives**: one parameter with the backend trying person then organisation: two reads per request, and an
  unknown id would cost both (rejected).

## R-07 — Role filter

- **Decision**: reuse F-023's `withRole` (`services/bff/src/risks/risk-lists.ts`, already reused by F-021): links in
  that role whose artefact is one of the matching items, read as the user, 100 ids a call. A retired role is matched
  like any other (BRU-09). A role id that is not in the role table is dropped like a hidden stakeholder (FR-006 rule
  applied to every filter value). The role choices on screen come from F-014's `listReferenceValues("role")`, retired
  roles included, as F-021's filter bar does (**Observed** `CommitmentFilterBar.tsx:33-44`).
- **Why**: P3; FS-DM-05 ("has role X when any of its links has role X").

## R-08 — Owner filter and owner choices

- **Decision**: `listAccountabilityOwners` returns the hub users who are the responsible person of at least one issue,
  commitment or risk the viewer may open, removed items left out, any status. Names come from F-014's
  `hubUserNamesOf` (internal person records, hub-wide and general; **Observed** `register-facts.ts:120-130`). An `owner`
  value that is not one of these choices is dropped like a hidden stakeholder: an owner who holds only hidden items
  cannot be told apart from an unknown id.
- **Why**: FR-005 Owner, FR-006, Story 4 sc. 1 (the owner of a hidden item is not named "as owner of that item").

## R-09 — Read-only: refusing a move or change

- **Decision**: the contract declares GET operations only. The backend's router returns `undefined` for any other
  method on `/api/v1/accountability…`, so the server answers 404 `not_found` with no store call (**Observed**
  `services/bff/src/server.ts:457`). The board is drawn with F-021's `Board` without `canDrag`, `onDropCard` or
  `cardControls`, so it offers no drag handle and no "Move to…" menu.
- **Why**: FR-008. No new problem type (P3); nothing to write, so nothing to roll back.
- **Alternatives**: declared write operations that always answer 403: extra contract surface for routes that do not
  exist (rejected).

## R-10 — Counts and caps

- **Decision**: at most 1,000 rows per table (F-021 R-10), so at most 3,000 items; `complete: false` when a read was
  cut off, and the screen says the list may be short. The list `total` and each column `total` are counts of the
  returned items only. Owner group headings carry no number (FR-004, FR-014). The pinned "Overdue" and "Due soon"
  sub-headings inside an owner group carry no number either: a count there would measure one person (Q3). F-021's
  `PinnedGroups` always prints a count (**Observed** `PinnedGroups.tsx:28`), so CR-F026-01 adds `showCount` (default
  `true`, F-021 unchanged).

## R-11 — Restricted reads and the sensitivity badge

- **Decision**: every table read goes through F-006's `listRecords` / `listIn` sequence, which writes the access-log
  entry for each restricted row returned and fails closed with `log_unavailable` (**Observed** `register-reads.ts`
  header). Rows carry `sensitivity`; the web shows F-050's `SensitivityBadge` on every `restricted` row and card.
- **Note**: rows read to work out order and totals are logged even when not on the page shown, as for F-021 (**Inferred**
  from the shared read sequence). This logs more, never less.

## R-12 — Navigation and refusal for other roles

- **Decision**: the navigation item `accountability` exists with `built: false` (**Observed**
  `navigation-catalogue.ts:87`). The environment profile already gives it to exactly the six roles of FR-011
  (**Observed** `tests/fixtures/environment-profiles/simulated-local.json:142`), and F-006 lists `accountability` as a
  business area (**Observed** `packages/access-model/areas.ts:10`). CR-F026-02 sets `built: true`. The doors take
  F-006's role step `view` on the business class, so the hub administrator, the compliance reviewer and the UST
  support administrator get 403 `not_allowed`, shown as the shell's plain-English refusal.
- **Why**: no new right (P3).

## R-13 — Issue links before F-022

- **Decision**: the web makes an issue row a link only when a page is registered for the navigation item `issues`
  (`featurePageOf("issues")`, F-010's registry). Today none is (**Observed**: no `registerFeaturePage("issues"…)`), so
  issue rows and cards are not links. When F-022 registers its page, they become links with no F-026 change.
  The contract carries no link field.

## R-14 — Pack cases and seeded people

- **Decision** (DEC-F026-03, synthetic-data owner):
  - **S1** `PACK-PER-3008` (external, Network, general; organisation `…000000003008`; 0 links in pack 2.16.0,
    **Observed**). **S2** `PACK-PER-3007` (same organisation; 6 links today, **Observed**). **S3** `PACK-PER-3040`
    (external, Network, general; 0 links, **Observed**), so `ACV-HIDDEN-ONLY` is its only linked item.
  - Owners and test users come from F-021's test-user profiles, matched to existing seeded users by `userFitting`
    (**Observed** `data/synthetic/config/commitment-plan.json` `testUserProfiles`): `engagerOwner` (engager),
    `relOwner` (relationship owner), `lead` (S&E lead), `steward` (data steward), `retailOwner` (owner of the
    Retail-facing cases). Testers: `engagerGeneral` (Network, no restricted clearance), `engagerOwner` (Network,
    restricted), `retailEngager` (Retail-facing), `execFull` (SRIH Executive only), `admin` (hub administrator). All
    exist, so no seeded user is added (FR-018 item 9).
  - Roles: stakeholder roles `Regulator` and `Policy setter`, client role `Distributor`, retired role `Former Liaison`
    (`PACK-ROL-3001`, `active: false`, **Observed**).
  - Pack version 2.16.0 → **2.17.0** (next minor). If another feature takes 2.17.0 first, the next free minor is used
    at merge and recorded in `implementation-notes.md`. F-025 and F-027 also plan 2.17.0; the version is settled at merge
    time in merge order, and is one value in `config/pack.json` that tests read rather than type.
- **Reconciliation**: the shares of SYN 9.3 are not taken over the whole records seed (the seed's Done share is
  13 of 98, against a 55% target, and `npm run reconcile` passes today; **Inferred**). Named test cases are outside
  the reconciled population, as F-021's are. The 22 new items are added the same way, and `npm run reconcile` is a
  required check (TS-16).

## R-15 — Speed checks

- **Decision**: quick checks under WVR-PERF-01 (**Observed** approved by the product owner on 9 Dec 2026, expiry at
  F-036 G4 or 31 Mar 2027): a few loads of the list, the board and three filtered views at 3 s and 5 s, and store-call
  budgets per door (TS-20, TS-24). The 95% measure over many loads is the end-to-end pass in F-036.
- **Why**: NFR-001 and SC-007 keep their budgets; only the long runs move.

## R-16 — Agent-written pack text

- **Decision**: titles for the 22 items are written by the coding agent in `config/accountability-plan.json` under
  WVR-002, logged in `answer-key/writing-audit.json` and screened (decision 5). No description, state of play,
  closure note or reason is shown by the view, but the tables need them; they reuse the plan file's short fixed
  sentences, also logged and screened.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/026-accountability-view/spec.md` | G2-approved | `8278dd7878a7` |
| `governance/approvals/026-accountability-view/G2.yaml` | 2026-12-10 | `db719f72683d` |
| `specs/026-accountability-view/reviews/spec-review.md` | Pass 1 | `3823632676a3` |
| `packages/commitment-rules/due-state.ts` | merged F-021 | `0332045a340f` |
| `packages/commitment-rules/board-column.ts` | merged F-021 | `730e7ac3cc56` |
| `services/bff/src/commitments/commitment-lists.ts` | merged F-021 | `4cb7f7064a6d` |
| `services/bff/src/risks/risk-lists.ts` | merged F-023 | `af1f1449327a` |
| `services/bff/src/register/roll-up.ts` | merged F-014 + F-016 | `8cbf3cddd98a` |
| `services/bff/src/register/register-facts.ts` | merged F-014 | `512c0c603844` |
| `services/bff/src/server.ts` | merged | `8f6e5de986fd` |
| `apps/web/src/shared/records/Board.tsx` | merged F-021 | `3aed660fa010` |
| `apps/web/src/shared/records/PinnedGroups.tsx` | merged F-021 | `9d71d2ff5670` |
| `packages/navigation-catalogue/navigation-catalogue.ts` | merged F-010 + F-021 | `274cdd65f149` |
| `packages/access-model/areas.ts` | merged F-006 | `e93e2a3dcbc2` |
| `tests/fixtures/environment-profiles/simulated-local.json` | merged | `25fba1fea370` |
| `data/synthetic/seeds/sys-006.json` | pack 2.16.0 | `4117feffcec9` |
| `data/synthetic/config/commitment-plan.json` | F-021 | `664d428073c7` |
| `data/synthetic/reconcile-local-pack.ts` | merged F-048 + F-021 | `829b9108fe17` |
| `specs/023-risk-and-escalation-register/contracts/risk-bff.openapi.yaml` | merged F-023 | `e24640e6265a` |
| `governance/decisions/WVR-PERF-01-speed-tests-end-to-end.md` | approved 9 Dec 2026 | `c9a8d9e1eefe` |
| `governance/decisions/WVR-002-build-time-ai-writer.md` | 1 Dec 2026 | `91a1c1d7b4cf` |
