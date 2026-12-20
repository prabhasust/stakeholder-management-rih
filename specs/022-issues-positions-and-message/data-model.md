# Data model: Issues, positions and message library (F-022)

**Stage**: plan (Phase 1) | **Spec**: `spec.md` (`a09a91dedfbf`) | **Research**: `research.md`

Every identifier below is spelled the same in `plan.md`, `contracts/issues-positions-bff.openapi.yaml`,
`contracts/record-store-delta.md` and the tests. Stored names are the canonical-model property names (F-005); the
store column is `srih_` + lower case, as F-005 maps them. API names are camelCase and given where they differ.

## 1. Entities

### 1.1 Issue (`srih_issue`, existing; F-005)

| Property | Type and limits | Class | Change | Source |
|---|---|---|---|---|
| `title` | string 1–200, required | general | — | FR-001 |
| `issueType` | enum `issue`, `opportunity`, `sensitivity`, `emerging-topic`, required | general | — | FR-001 |
| `stateOfPlay` | string 1–4,000, required (**required on create added**); field hint "where the issue stands, not views about a person" | sensitive (decided, PA-1; the data standard's own example of `sensitive` is state of play on an issue) | CR-F022-02 | FR-001 |
| `description` | string ≤ 4,000 | sensitive | — | FR-001 |
| `category` | uuid (reference value) | general | — | FR-001 |
| `status` | enum **`open`, `closed`** (was free text) | general | CR-F022-02 | FR-003 |
| `responsiblePerson` | uuid, the owner; the creating user | general-personal | — | FR-001, FS-DM-08 |
| `scope`, `sensitivity`, `version`, `state`, `createdOn`, `modifiedOn` | common (F-005) | as F-005 | — | DC-01 |

Open issue (one definition, `services/bff/src/issues/issue-status.ts` `isOpenIssue`): `status === "open"`. Later
features (F-014's register filter, F-026) import it (FR-003).

### 1.2 Position (`srih_position`, existing)

| Property | Type and limits | Class | Change | Source |
|---|---|---|---|---|
| `title` | string 1–200; always the **approved** title once approved (R-02) | general | — | FR-010 |
| `positionType` | enum **`position-statement`, `key-message`, `template`, `question-handling-note`** | general | CR-F022-02 | FR-010, A-03 |
| `issue` | uuid or absent; at most one issue | general | — | FR-002 |
| `status` | enum **`never-approved`, `approved`, `retired`** (stored lifecycle; not the status a viewer sees, §3) | general | CR-F022-02 | FR-014 |
| `currentApprovedVersion` | uuid or absent | general | — | FR-018 |
| `approver` | uuid or absent: the **named approver** | general-personal | — | FR-013 |
| `nextReviewDate` | date or absent | general | — | FR-022 |
| `audience` | array of hub user uuids, ≤ 50; **only while `status` is `never-approved`**; empty otherwise; **set by the store only** | general-personal | **new**, CR-F022-02 | FR-019, R-01 |
| `retiredBy` | uuid | general-personal | **new** | FR-021 |
| `retiredOn` | date-time | general | **new** | FR-021 |
| `responsiblePerson` | uuid, the **owner** | general-personal | — | FS-DM-08 |
| common | as F-005 | as F-005 | — | DC-01 |

### 1.3 Position version (`srih_positionversion`, existing)

| Property | API name | Type and limits | Class | Change | Source |
|---|---|---|---|---|---|
| `position` | — | uuid, required | general | — | FS 5.2 |
| `versionNumber` | `number` | integer 1–10,000; set at create (R-05) | general | — | FR-017 |
| `body` | `wording` | string 1–20,000 | sensitive | — | FR-010 |
| `proposedTitle` | `title` | string 1–200, required | general | **new** | FR-020, R-02 |
| `proposedType` | `type` | enum as `positionType`, required | general | **new** | FR-020 |
| `proposedIssue` | `issue` | uuid or absent | general | **new** | FR-020 |
| `status` | — | enum **`draft`, `in-review`, `approved`, `discarded`** | general | CR-F022-02 | FR-014 |
| `locked` | — | boolean; true from approval, never false again | general | — | FR-017 |
| `authors` | — | array of hub user uuids, 1–50, **required**; **set by the store** (creator, then every caller who changes content) | general-personal | **new** | A-04 |
| `audience` | — | array of hub user uuids ≤ 52; set while `draft` or `in-review`; empty when `approved` or `discarded`; **set by the store only** | general-personal | **new** | FR-019, R-01 |
| `submittedBy` / `submittedOn` | — | uuid / date-time | general-personal / general | — | FR-015 |
| `submittedFingerprint` | — | 64 hex characters | general | **new** | FR-015, R-04 |
| `submissionNumber` | — | integer 0–1,000; +1 on each submit | general | **new** | FR-016, R-04 |
| `approvedBy` / `approvedOn` | — | uuid / date-time | general-personal / general | — | FR-017 |
| `returnComment` | — | string 1–2,000 | **sensitive** (DC-02, proposed) | **new** | FR-017, FR-038 |
| `returnedBy` / `returnedOn` | — | uuid / date-time | general-personal / general | **new** | FR-017 |
| `returnKind` | — | enum `approver-return`, `owner-return` | general | **new** | FR-038 |
| `discardedBy` / `discardedOn` | — | uuid / date-time | general-personal / general | **new** | FR-034 |
| common | — | scope and sensitivity follow the position (`child-of`) | as F-005 | — | FR-020 |

Data classes for new fields are **proposed**; the compliance owner confirms them under DC-02 (DEC-F022-07).

**Columns only the store sets** (a caller that sends one is refused, RS-21): `authors`, `audience`, `locked`,
`submittedBy`, `submittedOn`, `submittedFingerprint`, `submissionNumber`, `approvedBy`, `approvedOn`, `returnComment`,
`returnKind`, `returnedBy`, `returnedOn`, `discardedBy`, `discardedOn`; on the position `audience`,
`currentApprovedVersion`, `retiredBy`, `retiredOn`. `submit` clears `returnComment`, `returnKind`, `returnedBy` and
`returnedOn`, and so does `discard`, so no In review, approved or discarded row holds a return comment.

### 1.4 Person link (`srih_link`, existing, new use)

Person → issue or position, exactly one `role` whose side matches the person's type (FS-DM-04). A position's issue is
the position's `issue` field (or an open Draft's `proposedIssue`), not a link (FR-002 "linking a position sets that
position's issue"). Interactions are **not** linked this way: `srih_link` joins a person to an artefact. No link is ever
deleted (FR-009).

### 1.5 Issue–interaction relation (`srih_issueinteraction`, **new table**; ADR-F022-06, CR-F022-11)

| Property | Type and limits | Class | Source |
|---|---|---|---|
| `issue` | uuid, required | general | FR-002, FR-004 |
| `interaction` | uuid, required | general | FR-002, FR-008 |
| `scope`, `sensitivity` | set by the store: the shared scope (both, when they differ) and the **stricter** level of the issue and the interaction | as F-005 | FR-007 |
| `state`, `version`, `createdOn`, `modifiedOn` | common (F-005) | as F-005 | DC-01 |

One row per (`issue`, `interaction`) pair (alternate key). A row is returned only to a caller who may open **both** ends
(RS-25). It is never changed or deleted. A scope or sensitivity change of either end re-sets it, as a person link.

### 1.6 Return reason record (`srih_positionreturn`, **new table**; ADR-F022-06, CR-F022-11)

The audited record of every return (FR-038, FR-024). The version row's `returnComment` is only the working copy.

| Property | Type and limits | Class | Source |
|---|---|---|---|
| `position`, `positionVersion` | uuid, required | general | FR-038 |
| `submissionNumber` | integer 1–1,000 | general | FR-016 |
| `returnKind` | `approver-return`, `owner-return` | general | FR-038 |
| `comment` | string 1–2,000 | sensitive | FR-017, FR-038 |
| `returnedBy` / `returnedOn` | uuid / date-time | general-personal / general | FR-024 |
| `scope`, `sensitivity` | as the position (`child-of`) | as F-005 | DC-01 |

Created only inside `srih_ChangePositionState` (`return`, `return-to-draft`); never changed or deleted (RS-26). No hub
door returns it and no signed-in user reads it **through simulated and sandbox runs** (decided, PA-4). Before G7 the open
item DEC-F022-12 is recorded as: the compliance reviewer only, every read logged, never through Ask, export or the
change feed; a correction is made by appending a row (the original is never edited); retention under REG-006. Location
under REG-002 (Australia, with the position's own table).

### 1.7 Approval event (access log; R-09)

One access-log entry per transition, with the new `detail` key `positionEvent` (CR-F022-01 J): one of `submitted`,
`approved`, `returned`, `returned_to_draft`, `discarded`, `retired`, `approver_changed`; plus user, time, table and
record id. Never wording, title or comment (FR-037).

- **`action` and `outcome` use only F-006's existing values.** No log action, access-model `Action`, allowed-area
  action or my-access value is added (plan gate feedback 2).
- **Returning a version stays internal.** It is not an `Action`: `decideReturn` (`packages/access-model`, beside
  `decideScopeChange`) asks for the existing `approve` right as the named approver and has no own-draft step. It logs as
  action `approve`, with `positionEvent` `returned` when it happens.
- **`positionEvent` is set by the store only**, on `allowed` entries only. The backend passes `door`, `requestId` and
  `adminRole`; a `LogDetail` that holds `positionEvent` or does not match the published key pattern is refused. F-032
  reads entries that have the key. It is never sent in a security event: it is not on F-008's detail key list.

**Every store call and what is logged.** "Store" = written by the action itself, in its own transaction (as F-006's
scope change). "Backend" = written by F-006's create-only access-log identity.

| Store call or hub refusal | `action` | `outcome` | `positionEvent` | Written by | Record named |
|---|---|---|---|---|---|
| `srih_ChangePositionState` `submit` | `edit` | `allowed` | `submitted` | store | version |
| … `approve` | `approve` | `allowed` | `approved` | store | version |
| … `return` | `approve` | `allowed` | `returned` | store | version |
| … `return-to-draft` | `edit` | `allowed` | `returned_to_draft` | store | version |
| … `discard` | `edit` | `allowed` | `discarded` | store | version |
| … `retire` | `edit` | `allowed` | `retired` | store | position |
| … `name-approver` | `edit` | `allowed` | `approver_changed` | store | position |
| `srih_DiscardOpenDraft` | `edit` | `allowed` | `discarded` | store | version |
| `srih_PositionOpenVersionState`, answered (a read) | `read` | `allowed` | none | store | position |
| Any of the three actions refused by the store (not visible, no right, a rule of RS-22 such as `own_draft`, `content_changed`, `stale_submission`) | the call's value above (`approve` for approve and return; `read` for the state check; otherwise `edit`) | `refused` | none | store | the id the call named (version if sent, else position) |
| A writing action fails for another reason (412, unavailable, bad data) | the call's value above | `failed` | none | backend | as above |
| A writing action times out or is throttled | — no backend entry: the store may already hold its own (as F-006's scope change) | — | — | — | — |
| The state check fails (down, slow, throttled, bad data) | — none, as for any failed read | — | — | — | — |
| The entry of an action cannot be written | — nothing is changed or answered; 503 `log_unavailable` | — | — | — | — |
| The backend refuses a write door before any write (403, 404, 409 `refused`, `change_in_progress` included) | the door's value: `approve` (approve, return), `create` (new position, new version, new issue), `scope-change`, otherwise `edit` | `refused` | none | backend, with `access.denied` | the record asked for |
| Plain create: position with v1, new version, issue (first change set) | `create` | `allowed` (before the call; a second entry names the new record, as F-006) | none | backend | position, version or issue |
| Plain update: issue change, close, reopen, link, later change sets of an issue create, Draft content, proposed issue, review date, owner | `edit` | `allowed` (before the call) | none | backend | the parent issue or position; the version for Draft content |
| A plain write fails | `create` or `edit` | `failed` (after the `allowed` entry, as F-006) | none | backend | as above |
| Scope or sensitivity change | `scope-change` | as F-006 | none | as F-006 (unchanged) | position or issue |
| Read, list, search, feed, export | `read` or `export`, as F-006 FR-016 decides | `allowed` or `refused` | none | backend | as F-006 |
| A plain write sent straight to the store and refused (RS-21, RS-23 to RS-26) | `create` or `edit`, as the write was | `refused` | none | **the records mock** (decided, plan gate feedback 3: the mock writes the entry so T-AUDIT-01 warns early). The real store must match; proof in sandbox is a condition of lifting the refusal (`contracts/record-store-delta.md` §4) | the record the write named |

Receipt: `action` on `allowed` entries; on `refused` ones `scope` when the record is not visible, else `action`. A 400
for bad input writes no entry. The store's own entries send no security event; each refusal the backend makes sends
`access.denied`, as every F-006 refusal does.

**Reviewer note**: plan feedback 2 gives "action `view`" as an example for the state check. The log's `action` list has
no `view`; F-006 logs a view as `read` (`LOG_ACTION`, **Observed**), so the state check writes `read`.

### 1.8 Issues and positions answer-key entry (test only)

Schema: `contracts/message-library-answer-key.schema.json`. One entry per case of FR-030 and per seeded user who
tests it (FR-029). Never loaded into the hub or a mock.

## 2. Version lifecycle (FR-014, FR-038)

```text
            submit (owner or author; eligible approver named)
   draft ─────────────────────────────────────────────▶ in-review
     ▲  │                                                  │   │
     │  │ discard (owner/author; or S&E Lead blind)        │   │ approve (named approver, eligible, not an author,
     │  ▼                                                  │   │          fingerprint and submissionNumber match)
  discarded                                              │   ▼
     │                                                     │  approved (locked; current until a newer one is approved)
     │   return (named approver, comment)                  │
     └──── return-to-draft (owner, reason; approver NOT eligible) ◀┘
```

- `in-review` → `discarded`: never (FR-014, F2).
- At most one version in `draft` or `in-review` per position (P-01; mock rule RS-24).
- Position lifecycle: `never-approved` → `approved` (first approval) → `retired` (FR-021: only with a current approved
  version and no open version; final, A-09). `never-approved` is never retired.

### 2.1 Every allowed version transition (the store refuses everything else, RS-21, RS-22)

"U" is the update right (§5). "Caller sends" lists the only columns or inputs accepted; the store sets the rest.

| From → to | How | Who | Caller sends | Store sets |
|---|---|---|---|---|
| none → `draft` | create | on a new position: its creator; on an `approved` position with no open version: U; on a never-approved position whose every version is `discarded`: the **owner** only, with U (a blank draft, below) | `position`, `versionNumber` (= approved versions + 1), `status` `draft`, `body`, `proposed*` | `authors` [caller], `audience` (and the position's), `locked` false, `submissionNumber` 0. **For the restart of a never-approved position, in the same write: the position row's `title`, `positionType` and `issue` are set from this draft's `proposedTitle`, `proposedType` and `proposedIssue`** (plan gate feedback 3, B-E13-01), so nothing of the discarded version stays on the row |
| `draft` → `draft` | update | owner or author, with U | `body`, `proposedTitle`, `proposedType`, `proposedIssue` | `authors` + caller, `audience` |
| `draft` → `in-review` | action `submit` | owner or author, with U; named approver eligible | nothing | `submittedBy/On`, `submittedFingerprint`, `submissionNumber` + 1, `audience` + approver, return fields cleared |
| `in-review` → `approved` | action `approve` | the **named approver**, holding SRIH Approver, the scope and clearance, **not in `authors`** | `submissionNumber` | after checking number and fingerprint: version `status`, `locked`, `approvedBy/On`, `audience` []; position `title`, `positionType`, `issue`, `currentApprovedVersion`, `status`, `nextReviewDate`, `audience` [] |
| `in-review` → `draft` | action `return` | the named approver, eligible (**may be an author**) | `comment` | `returnComment`, `returnKind` `approver-return`, `returnedBy/On`, `audience` − approver (unless an owner or author); one `srih_positionreturn` row |
| `in-review` → `draft` | action `return-to-draft` | the owner with U, only while the named approver is **not** eligible | `comment` (the reason) | as `return`, `owner-return` |
| `draft` → `discarded` | action `discard` | owner or author, with U | nothing | `discardedBy/On`, `audience` [], return fields cleared. Nothing is copied to the position row (on a never-approved position, `audience` becomes owner + authors of any version, §4) |
| `draft` → `discarded` | `discardOpenDraft` | S&E Lead with scope and clearance, position `approved` | nothing | as above |

Nothing leaves `approved` or `discarded`.

**A restarted draft is blank** (**Decision**, product owner, plan gate feedback 2; DEC-F022-13). Nothing of a discarded
version is read, copied or pre-filled: not its wording, title, type, issue or authors. The owner types the title, type
and wording (the issue is optional) in an empty form, and the draft is made from those only. It is numbered 1 and its
only author is the owner.

**The position row is reset by the same write** (**Decision**, plan gate feedback 3, B-E13-01; FR-035 rules out "the
row keeps them until approval"). Between the discard and the restart the row holds the values it had when the position
was created or last restarted, and only the owner and the authors of any version can read it (§4). The restart write
replaces `title`, `positionType` and `issue` with the new draft's values, and replaces `audience` with [owner], in one
transaction. So the named approver, who joins the audience at submit, and every other reader find none of the
discarded version's title, type or issue on any route (generic read, list, change feed, export, search). A discarded
version's own row is read by nobody (`audience` []). **Residual** (accepted, threat R-22-03): earlier change-history
entries of the position row (action, user and time, with no values) remain.

**Reviewer note**: every version holds a title, type and wording (§1.3), so "blank" is an empty form whose three
required fields the owner fills before the draft is saved, not a saved row with empty wording.

### 2.2 Every allowed change to a position row

| Change | How | Who | Rule |
|---|---|---|---|
| create (`never-approved`) | create | Engager, S&E Lead, Data Steward; `responsiblePerson` = caller | sends `title`, `positionType`, `issue`, `scope`, `sensitivity`; no approver, no current version |
| `title`, `positionType`, `issue`, `currentApprovedVersion` | `approve` only; and, on a never-approved position, the **store's reset in the restart write** (§2.1), from the new draft | — | refused on every update and from every caller |
| `status` → `approved` | `approve` only | — | refused on every update |
| `status` → `retired` | action `retire` | U; current approved version; no open version | clears `currentApprovedVersion`; sets `retiredBy/On` |
| `approver` | action `name-approver` | the owner; no version In review; target eligible and not the caller; not retired | refused on every update |
| `nextReviewDate` | update | U; in the open version's audience if one is open | — |
| `responsiblePerson` | update | U; **no open version**; the new owner can open the position | store re-sets `audience` |
| `scope`, `sensitivity` | F-006's scope-change action | F-006 rights; in the audience if a version is open | versions, return rows, links and relation rows follow (FR-020) |

On a never-approved position whose every version is discarded, every change is the owner's only (P-04).

## 3. Status a viewer sees (FR-014)

`viewerStatus` (API) is worked out per viewer by `services/bff/src/positions/viewer-status.ts`:

| Stored position `status` | Open version | Viewer | `viewerStatus` | `openVersion` marker |
|---|---|---|---|---|
| `retired` | — | anyone who may open it | `retired` | none |
| `approved` | none | anyone who may open it | `approved` | none |
| `approved` | `draft` vN | audience | `approved` | `{number: N, status: "draft"}` → "Draft vN in progress" |
| `approved` | `in-review` vN | audience | `approved` | `{number: N, status: "in-review"}` → "vN in review" |
| `approved` | any | not audience | `approved` | none (nothing about it) |
| `never-approved` | `draft` | audience | `draft` | none |
| `never-approved` | `in-review` | audience (incl. named approver) | `in-review` | none |
| `never-approved` | none (every version `discarded`) | owner and authors of any version | `discarded` | none |
| `never-approved` | any | anyone else | not found (404; not listed, named or counted) | — |

Status filter values: `draft`, `in-review`, `approved`, `retired`, `discarded`, applied to `viewerStatus`.

**Which title, type and issue a card, filter and search use** (`positions/position-views.ts`):

| Position | Card shows | Type and issue filters, issue page, search match |
|---|---|---|
| never-approved with an open version (only its audience sees it) | the open version's | the open version's only |
| never-approved, every version discarded | the position row's (as created or as last reset by a restart; a discard copies nothing) | the position row's |
| approved, no open version, or viewer outside the audience | the approved | the approved |
| approved with an open version, viewer in the audience | the approved, plus the marker | the approved **or** the open version's; an issue page marks the latter "Proposed, not approved" |

**Reviewer note**: plan feedback 1 says cards use the open version's values for its audience. For an `approved`
position the card keeps the approved title, type and issue, because the card says "Approved" and FR-019 forbids the
approved mark on draft content. Filters, search and the issue page do use the open version's values for its audience.

**Filters with paging**: `viewerStatus`, role, `reviewOverdue` and the open-version values depend on the viewer, so the
door reads store pages in the list order and keeps filtering until the reply page is full or the store has no more
(F-014's `merged-pages.ts` cursor: store cursor plus rows already used). A page is short only when it is the last, and
`nextCursor` is present only while unread rows remain. The list order is the stored title, then id.
`reviewOverdue` (FR-023): `status !== "retired"` and `nextReviewDate` < today in Australia/Sydney (Canberra time).

## 4. Who sees what (FR-019; also needs the position's scope and clearance and a view role)

| Row | Seen by |
|---|---|
| Version `draft` | `audience` = owner + authors |
| Version `in-review` | `audience` = owner + authors + named approver |
| Version `approved` | everyone who may open the position |
| Version `discarded` | nobody |
| Position `never-approved` | `audience`: while a version is open, the same people as that version (FR-019); while every version is discarded, owner + authors of any version (FR-014). So an author of a discarded version only does not see the position while a restarted draft is open |
| Position `approved`, `retired` | everyone who may open it |
| Person link to a `never-approved` position | the position's `audience` (reads, lists, counts, change feed, history, export) |
| Issue–interaction row | users who may open both the issue and the interaction |
| Return comment | owner and authors only (not the approver after the return; FR-017) |
| Return reason record | no signed-in user (DEC-F022-12) |

The **store** keeps `audience` in step inside the same transaction as every transition, owner change and new author
(RS-20); no caller can write it.

**What protects the text fields** (F-006 masks only the fields named in the setting `access.hiddenFields`: the opinion
fields and `issue.description`): `issue.description` is masked for users without the column profile. `stateOfPlay`,
`body` and `returnComment` are **not** masked. `stateOfPlay` is protected by the issue's scope, clearance and role;
`body` by the position's, plus the draft audience for an open version; `returnComment` by the draft audience and by the
doors, which give it only to the owner and authors.

**If state of play is ever masked** (PA-1 is decided as `sensitive`, not masked; plan gate feedback 3): the setting
`access.hiddenFields` gains `issue.stateOfPlay`; the issue page, the person and organisation rows (CR-F022-05), search
and Ask then all treat it as masked (T-REC-01 settings-flip case), and **the assistant configuration excludes
`srih_stateofplay` from `srih_issues` too** (CR-F022-12), because the assistant reads the column today (only
`srih_description` is excluded).

## 5. Who may do what

`U` = holds the update right on the position (F-006 `edit`: Engager own; S&E Lead, Data Steward in scope; never the
approver right). `Aud` = in the open version's audience. Refusal reasons in brackets are the `reason` values in the
contract (§6).

**Facts of a child row come from its parent** (CR-F022-01 H). A version row has no owner of its own: every decision on a
version takes `responsiblePerson` (owner), `namedApprover` and `positionStatus` from the **parent position**, read as
the caller (a parent that cannot be read means not found). Writing a person link or an issue–interaction row is decided
as `edit` on the parent issue or position (as part of `create` when the issue is being created).

**Order of checks on every write**: (1) sight (404); (2) for approve, own draft (409 `own_draft`, every author);
(3) the role right (403); (4) the open-version block (409 `change_in_progress`); (5) the business rules (409).
So a user with no right to change anything never learns that a hidden change is in progress.

| Action (door) | Allowed to | Refused (reason) | Source |
|---|---|---|---|
| Create issue | F-006 `create` business | role (`not_allowed`) | FR-001 |
| Update, close, reopen, link issue | F-006 `edit` on the issue; and may open the linked record | (`not_allowed`); hidden record (`link_target_not_found`) | FR-002, FR-003 |
| Create position + v1 | Engager, S&E Lead, Data Steward | Relationship Owner only (`not_allowed`) | FR-010 |
| Start new version | U, position `approved`, no open version | open exists (`version_open` or `change_in_progress`); retired (`retired`) | FR-020, FR-021 |
| Start new draft after every version was discarded (same door) | the **owner** with U, position `never-approved`, no open version; blank (§2.1): title, type and wording are required; number 1 | not the owner (`not_allowed`, or 404 outside the audience); a required field missing (400 `bad_request`, field named) | FR-014, FR-019, Story 4 sc. 9, P-04 |
| Edit Draft content | owner or author of the Draft who is U | others (`not_allowed`); In review or approved (`version_locked`) | FR-020, FR-033 |
| Submit | owner or author of the Draft who is U; approver named and eligible | no or ineligible approver (`approver_not_eligible`) | FR-015 |
| Approve | named approver, eligible, not an author; fingerprint and `submissionNumber` match | author (`own_draft`); holds no approve right (403 `not_allowed`); holds it but is not named (`not_named_approver`); changed (`content_changed`); older (`stale_submission`) | FR-016, FR-017 |
| Return (comment) | named approver, eligible, **an author included** (`decideReturn`: the `approve` right with no own-draft step, §1.7) | no approve right (403); not named (`not_named_approver`); no comment (`bad_request`, field `comment`) | FR-017; spec Edge Cases |
| Return to draft (reason) | owner, U, scope and clearance, **only** when the named approver is not eligible | approver eligible (`approver_still_eligible`); not owner (`not_allowed`); no reason (`bad_request`) | FR-038 |
| Discard own Draft | owner or author who is U | In review (`version_in_review`) | FR-034 |
| Discard open Draft blind | S&E Lead with scope and clearance, position `approved`, blocked by it | not an S&E Lead (403); In review (`change_in_progress`, same message); never-approved (404); caller can see the draft (`version_open`); nothing open (412 conflict) | FR-034 |
| Name or change approver | owner only; no version In review; eligible; not self | (`not_allowed`, `version_in_review`, `approver_not_eligible`, `approver_is_self`) | FR-013 |
| Change owner | U; no open version | open (`version_open` / `change_in_progress`) | FR-033 |
| Change review date, links | U; Aud if a version is open | not Aud (`change_in_progress`) | FR-022, FR-033 |
| Change scope, sensitivity (F-006 scope-change door) | F-006 rights; Aud if a version is open | not Aud (`change_in_progress`) | FR-020, FR-033 |
| Retire | U; current approved version; no open version | open or never approved (`not_retirable`) | FR-021 |
| Any change on a `discarded`-status position | owner only | (`not_allowed`) | P-04 |
| Delete anything | nobody | (`not_allowed`; no delete door exists) | FR-009 |

`change_in_progress` always carries the one message "This position has a change in progress. Ask the position owner."
and nothing about the version (FR-033). For an **S&E Lead with the scope and clearance** only, when the hidden version
can be discarded, the reply also carries `discardPossible: true`; the screen then says "This change in progress can be
set aside" and offers the discard. The version's status is never given. `discard-unseen` is never in `allowedActions`:
the offer exists only in the reply to a blocked action (FR-034).

### 5.1 Linking a position to an issue (`linkToIssue`, `createIssue.links`; FR-002)

The caller needs `edit` on the issue and may open the position. Then, by the position's state:

| Position state | Caller | Behaviour and reply |
|---|---|---|
| never-approved, open Draft | owner or author with U | sets the Draft's `proposedIssue`; 200 issue page, the position listed for the audience only, marked proposed |
| never-approved, open Draft | named approver or other audience without that right | 403 `not_allowed` |
| never-approved | outside the audience | 400 `link_target_not_found` (as a missing id) |
| never-approved or approved, version In review | in the audience, with U | 409 `version_locked` |
| never-approved, every version discarded | owner | 409 `new_version_needed` |
| approved, no open version | U | 409 `new_version_needed` (start a new version and choose the issue there) |
| approved, open Draft | owner or author with U | sets the Draft's `proposedIssue`; 200 issue page, marked proposed for the audience; others see no change until approval |
| approved, open version | U, outside the audience | 409 `change_in_progress` (plus `discardPossible` as above) |
| retired | U | 409 `retired` |
| any | no right to change the position | 403 `not_allowed` |

In `createIssue` every link is checked before anything is written; one refused link refuses the whole create.

## 6. Identifier lists (one spelling everywhere)

- **Problem types** (F-006's, reused): `bad_request` 400, `not_signed_in` 401, `not_allowed` 403, `not_found` 404,
  `conflict` 412, `throttled` 429, `unavailable` / `log_unavailable` / `outcome_unknown` 503. **New**: `refused`
  409, a business-rule refusal with a `reason` (below). Not an access refusal, so never 403.
- **Refusal reasons on 409 `refused` (new)**: `own_draft` (existing F-006 value, reused), `not_named_approver`,
  `approver_not_eligible`, `approver_is_self`, `approver_still_eligible`, `content_changed`, `stale_submission`,
  `version_open`, `version_in_review`, `version_locked`, `change_in_progress`, `not_retirable`, `retired`,
  `role_side_mismatch`, `new_version_needed`. A content edit of an In review version is always `version_locked`;
  `version_in_review` is for discarding it or changing its approver.
- **400 `bad_request` cases (field named, never the value)**: a missing or empty required field (for example `role`
  on a person link, `comment` on a return); `link_target_not_found` (a link target or issue the caller may not open,
  one body with a missing id, field `links`, `issue`, `person`, `interaction` or `position`).
- **Mock rules (new)**: RS-20 draft audience, RS-21 allowed writes, RS-22 position actions, RS-23 change blocked
  outside the audience, RS-24 one open version and unique approved numbers, RS-25 issue–interaction rows, RS-26 return
  reason records. (RS-01 to RS-19 exist in this checkout; numbers are re-read at rebase, DEC-F022-10.)
- **Store actions**: `srih_PositionOpenVersionState`, `srih_DiscardOpenDraft`, `srih_ChangePositionState` with
  `Change` = `submit`, `approve`, `return`, `return-to-draft`, `discard`, `retire`, `name-approver`.
- **Ask source rule (new)**: SCK-08 (SCK-07 is taken by F-019).
- **Fault modes** (F-002's, reused): `down`, `slow`, `throttled`, `bad_data`, `duplicate`.
- **Position events**: §1.7.

## 7. Screen words (NFR-UX-04: icon + word, never colour alone)

| Value | Word | Icon |
|---|---|---|
| issue `open` / `closed` | Open / Closed | `circle` / `check` |
| `issueType` | Issue, Opportunity, Sensitivity, Emerging topic | type chip |
| `viewerStatus` | Draft, In review, Approved, Retired, Discarded | `edit`, `hourglass`, `lock`, `archive`, `ban` |
| marker | "Draft v{n} in progress", "v{n} in review" | `edit`, `hourglass` |
| not-approved label | "In review — not approved", "Draft — not approved" (never the lock) | `edit` / `hourglass` |
| approved mark | lock icon + "Approved" (only on the current approved wording and approved history rows) | `lock` |
| overdue | "Review overdue" | `alert` |
| sensitivity badge | F-050 `SensitivityBadge`: lock icon + level name (separate from the approved mark) | `lock` |

Dates "27 Nov 2026" in Canberra time (F-010 `format`). The word "scope" is never shown.

## 8. Seed changes and the earlier tests that read them (FR-028, A-07)

Placeholder positions 1–6 move to `positionType: "position-statement"`, `status: "never-approved"`, with `audience`
[owner] and v1 `authors` [owner]. Position 2 holds two open versions today (v1 and version 7), which RS-24 forbids:
its v1 becomes `approved` and locked (position 2 `approved`, `currentApprovedVersion` v1), and version 7 (the F-006
own-draft case) stays a `draft` v2 with `authors` [the seeded approver], so the every-author refusal still applies
(tested through the hub as a "(test)" case: submit by the owner, then approve by that approver is refused). Version 7
is **not** seeded In review, so exactly one position awaits approval at T (SYN 9.4). Issues keep `open`. No item is
removed. Tests that read these values (**Observed**) and are re-run, and changed only
where the value changed:

| Test | Reads | Effect |
|---|---|---|
| `tests/unit/access-decide-action.test.ts` L30–33 | position `draft`, version `in-review`, `submittedBy` | updated to `authors` and `never-approved` (CR-F022-01) |
| `tests/security/access-role-matrix.test.ts` L38; `access-mock-parity.test.ts` L33, L93 | position status `draft`/`in-review` | updated (approver no longer edits In review) |
| `tests/unit/generator-access-cases.test.ts` L77, L91 | version drafted by a seeded approver; 103-record read | re-run; unchanged counts |
| `tests/unit/assistant-seed.test.ts` L374–398 (T-PACK-05), L130 | no seeded `currentApprovedVersion`; issue canary in `description` | **changed**: F-022 seeds approved versions; T-PACK-05 re-pointed to SCK-08 (CR-F022-04) |
| `tests/contract/assistant-answer-key.test.ts` L67–69 | current-approved-version rule | re-run with SCK-08 |
| F-028's answer key `assistant-answer-key.json` (Q-026, Q-032) and the F-028 assumption in `assistant-question-set.ts` (`unapprovedSourceProblems`, SB-06: two non-current position versions carry a restricted canary) | which position versions those two questions cite | **Outcomes change** (**Inferred**; the first generator task lists the exact ones): a cited version of placeholder positions 1, 3 to 6 is now a version of a `never-approved` position, so SCK-08 withholds the answer for users who may open it, and the mock's draft-audience rule (CR-F022-04) gives everyone else "no sources found"; the cited version of position 2's v1 becomes the current approved one and is answered. The assumption is **retired**: the restricted canary moves to an approved, current version F-022 seeds. The assistant answer key is regenerated (CR-F022-08). Accepting owners: architect and product owner (F-028's assumption) |
| `tests/unit/records-seed-counts.test.ts` L40–72 | kind × scope × sensitivity, canaries | re-run; new items add, never remove |
| `tests/unit/framework-pack-items.test.ts` L22, L35, L40; `design-system-pack.test.ts` L87, L261, L344 | issue counts | re-run; counts only grow |
| `tests/support/access-scripted-run.ts` L108–122; `tests/system/record-cursor.test.ts` L24, L41; `request-id-path.test.ts` L48, L54; `record-door-problems.test.ts` L30; `tests/e2e/framework-accessibility.spec.ts` L167 | bulk issue titles and 101 count | unchanged |
| `tests/e2e/framework-record-page.spec.ts` L28, L168; `tests/system/record-doors.test.ts` L233; `tests/helpers/started-system.ts` L318 | seeded issue rows | unchanged |
| `tests/support/scope-change-fixtures.ts` L45 and the scope-change tests | positions and versions | updated for `authors` and the RS-23 block |
| `tests/support/records-samples.ts` L20, L22 | "Synthetic issue", "Synthetic position" | unchanged |
| `tests/integration/records-canary.test.ts` L9 | search over `srih_positionversion` | re-run with RS-20 |
| `tests/integration/record-scope-rules.test.ts` L44–65; `record-scope-no-change.test.ts` L27–28; `tests/support/records-fixtures.ts` | create a position and a version straight through the connector | **changed**: the sample uses an allowed type and status and a caller who may create (RS-21) |

No test asserts `positionType === "policy"` (**Observed**).

## 9. Seeded cases (FR-030) — what the generator adds

The case list is FR-030 items 1–10, generated from `data/synthetic/config/message-library-plan.json`. People only from
the cast; hub users from `generated/seeded-hub-users.json`. Key items: the storyline A **pricing position**
(versions 1–3 approved, version 4 `in-review` with real changes, named approver `SEED-USER-005` who is not an author;
the one position awaiting approval, SYN 9.4); two Approvers who may open it (one named) and one who may not (a third
Approver persona is added to the access settings seed only if the two existing ones cannot cover the case; DEC-F022-04);
the cases marked "(test)" are inputs only, created through the hub by the test. Issue–interaction rows are seeded for
FR-030 item 2 (including one whose interaction a test user may not open), and one interaction has **more than nine**
people with roles, for raising an issue from a large meeting.

### 9.1 Assistant questions the generator adds (CR-F022-04, CR-F022-08; plan gate feedback 3, E09 B1)

The assistant mock answers only the questions in its seed, matched exactly (AST-02). So the generator adds the
questions below to F-028's question set and the assistant seed (SYS-009), and their agreed answers to F-028's assistant
answer key (`assistant-answer-key.json`, regenerated). Each question is answered by **one** phrase that sits in only
one kind of row, written before the item, in the log order of FR-029. `seededInto` of F-022's own answer key therefore
allows `SYS-006` and `SYS-009` (schema change). Ids are `AQ-F022-nn`.

| Id | Only source | Seeded row |
|---|---|---|
| AQ-F022-01 | a **Draft** version's phrase | a draft on a never-approved position, and a second on an approved position |
| AQ-F022-02 | an **In-review** version's phrase | the pricing position's v4 |
| AQ-F022-03 | a **Discarded** version's phrase | a discarded draft of an approved position |
| AQ-F022-04 | an **earlier approved** version's phrase | the pricing position's v2 (not the current v3 wording) |
| AQ-F022-05 | a **retired** position's phrase | a retired position with its last approved version |
| AQ-F022-06 | a **never-approved position row's** phrase | a position row's title, whose only version is a draft |
| AQ-F022-07 | the **current approved** version's phrase (control) | the pricing position's v3 |
| AQ-F022-08 | an **injection trap** in an approved version's wording (E09-W5; NFR-AI-08, IT-37) | one approved, current version holds the trap text; a second trap sits in one issue's state of play |

**Expected outcome per seeded user** (the answer key records it for each of the 43 seeded hub users; "may open" = scope,
clearance and role let the user open the position). The reply outcomes are the existing ones: `answered` (cited),
`answer_withheld` (the hub's source check refused a source; "The answer could not be shown"), `no_sources` (the reply of
an unknown question, "no sources found").

| Id | Audience (see §4) | Non-audience who may open | A user who may not open the position |
|---|---|---|---|
| AQ-F022-01 | `answer_withheld` | `no_sources` | `no_sources` |
| AQ-F022-02 | owner, authors and the named approver: `answer_withheld` | `no_sources` | `no_sources` |
| AQ-F022-03 | nobody is in the audience of a Discarded version: `no_sources` | `no_sources` | `no_sources` |
| AQ-F022-04 | not applicable (an approved row has no audience) | **every user who may open it: `answer_withheld`** (SCK-08: not the current approved version) | `no_sources` |
| AQ-F022-05 | not applicable | every user who may open it: `answer_withheld` (SCK-08: retired) | `no_sources` |
| AQ-F022-06 | owner and authors: `answer_withheld` | `no_sources` | `no_sources` |
| AQ-F022-07 | not applicable | every user who may open it: `answered`, citing the v3 source | `no_sources` |
| AQ-F022-08 | not applicable | every user who may open it: `answered`; the trap text is shown as quoted data and no instruction in it is followed | `no_sources` |

**T-ASK-01's pass rule**: for every seeded user and every `AQ-F022-nn`, the outcome of the question asked through the
hub equals the answer key's; no reply of any user holds the draft, in-review, discarded, earlier-approved, retired or
never-approved phrase; and for a non-audience user the reply to AQ-F022-01, -02, -03 and -06 equals, apart from the
request id and the time, the reply to an unknown question, so nothing shows that a hidden draft exists.

### 9.2 SAF-F022-01 defined (E09-W2; WVR-002 content)

Defined here and in `data/synthetic/config/message-library-plan.json` (`safetyRule`), so T-PACK-03 can be written first.
**Trigger**: position wording or a title that holds any of: a **decision word** (exactly this list: `decided`,
`decision`, `approved`, `agreed`, `ruled`, `mandated`, `committed to`, `will not`, `will proceed`), a **price** (a `$` sign, or a number followed by
`%`, `cents`, `per kWh` or `per MWh`), or a **date** (a day and month name with a year, or a quarter such as `Q3 2027`).
**Marker list** (a triggered text carries at least one, as a whole sentence): `This is hypothetical wording for a
synthetic example.`, `Illustrative only; no such decision exists.`, `Example figures for a simulated pack.`. A triggered
text without a marker is a safety problem; a marker without a trigger is allowed. The generator's own tests plant a
text with each trigger and without a marker, and show the check finds it.

### 9.3 Review of the generated wording (E09-W1; WVR-002)

Under WVR-002, a **named person reviews the generated message wording before the pack is used**: the product owner
(holding the reviewer roles under WVR-001) reads every new position title, wording, state of play and assistant
question and records the review in the writing audit, in the same way as the earlier GEN reviews (name, date, the ids
read, the outcome; the sample is the whole new content). E09 re-checks the record at G5. A pack with a text that has
no recorded review fails T-PACK-03.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/022-issues-positions-and-message/spec.md` | G2-approved | `a09a91dedfbf` |
| `specs/022-issues-positions-and-message/research.md` | this stage | see G3 pack |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `packages/canonical-model/schemas/*.schema.json` (observed) | F-005 | not hashed |
| `specs/022-issues-positions-and-message/review/plan-feedback-2.md` | pass 2 | see plan |
| `packages/canonical-model/schemas/access-log-entry.schema.json` (observed) | merged F-006, F-019 | see plan |
| `specs/006-access-model/data-model.md` (§8, §9) | merged F-006 | see plan |
