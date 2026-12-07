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
| `stateOfPlay` | string 1–4,000, required (**required on create added**) | sensitive | CR-F022-02 | FR-001 |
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
| `audience` | array of hub user uuids, ≤ 50; **only while `status` is `never-approved`**; empty otherwise | general-personal | **new**, CR-F022-02 | FR-019, R-01 |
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
| `authors` | — | array of hub user uuids, 1–50, **required** | general-personal | **new** | A-04 |
| `audience` | — | array of hub user uuids ≤ 52; set while `draft` or `in-review`; empty when `approved` or `discarded` | general-personal | **new** | FR-019, R-01 |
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

### 1.4 Link (`srih_link`, existing, new use)

Person → issue or position, exactly one `role` whose side matches the person's type (FS-DM-04); interaction → issue is
a link of `linkType` `interaction` (F-005 `x-artefact-tables`); a position's issue is the position's `issue` field, not a
link (FR-002 "linking a position sets that position's issue"). No link is ever deleted (FR-009).

### 1.5 Approval event (no new table; R-09)

One access-log entry per transition, written by F-006's create-only writer, detail key `positionEvent` with one of:
`submitted`, `approved`, `returned`, `returned_to_draft`, `discarded`, `retired`, `approver_changed`; plus user, time,
table, record id. Never wording, title or comment (FR-037).

### 1.6 Issues and positions answer-key entry (test only)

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
`reviewOverdue` (FR-023): `status !== "retired"` and `nextReviewDate` < today in Australia/Sydney (Canberra time).

## 4. Who sees what (FR-019; also needs the position's scope and clearance and a view role)

| Row | Seen by |
|---|---|
| Version `draft` | `audience` = owner + authors |
| Version `in-review` | `audience` = owner + authors + named approver |
| Version `approved` | everyone who may open the position |
| Version `discarded` | nobody |
| Position `never-approved` | `audience` = owner + authors of any version + named approver while a version is In review |
| Position `approved`, `retired` | everyone who may open it |
| Return comment | owner and authors only (not the approver after the return; FR-017) |

The backend keeps `audience` in step in the same change set as every transition, owner change and new author.

## 5. Who may do what

`U` = holds the update right on the position (F-006 `edit`: Engager own; S&E Lead, Data Steward in scope; never the
approver right). `Aud` = in the open version's audience. Refusal reasons in brackets are the `reason` values in the
contract (§6).

| Action (door) | Allowed to | Refused (reason) | Source |
|---|---|---|---|
| Create issue | F-006 `create` business | role (`not_allowed`) | FR-001 |
| Update, close, reopen, link issue | F-006 `edit` on the issue; and may open the linked record | (`not_allowed`); hidden record (`link_target_not_found`) | FR-002, FR-003 |
| Create position + v1 | Engager, S&E Lead, Data Steward | Relationship Owner only (`not_allowed`) | FR-010 |
| Start new version | U, position `approved`, no open version | open exists (`version_open` or `change_in_progress`); retired (`retired`) | FR-020, FR-021 |
| Edit Draft content | owner or author of the Draft who is U | others (`not_allowed`); In review or approved (`version_locked`) | FR-020, FR-033 |
| Submit | owner or author of the Draft who is U; approver named and eligible | no or ineligible approver (`approver_not_eligible`) | FR-015 |
| Approve | named approver, eligible, not an author; fingerprint and `submissionNumber` match | author (`own_draft`); not named (`not_named_approver`); changed (`content_changed`); older (`stale_submission`); ineligible (`approver_not_eligible`) | FR-016, FR-017 |
| Return (comment) | named approver, eligible | as approve; no comment (`bad_request`, field `comment`) | FR-017 |
| Return to draft (reason) | owner, U, scope and clearance, **only** when the named approver is not eligible | approver eligible (`approver_still_eligible`); not owner (`not_allowed`); no reason (`bad_request`) | FR-038 |
| Discard own Draft | owner or author who is U | In review (`version_in_review`) | FR-034 |
| Discard open Draft blind | S&E Lead with scope and clearance, position `approved`, blocked by it | In review (`change_in_progress`, same message); never-approved (404) | FR-034 |
| Name or change approver | owner only; no version In review; eligible; not self | (`not_allowed`, `version_in_review`, `approver_not_eligible`, `approver_is_self`) | FR-013 |
| Change owner | U; no open version | open (`version_open` / `change_in_progress`) | FR-033 |
| Change review date, links | U; Aud if a version is open | not Aud (`change_in_progress`) | FR-022, FR-033 |
| Change scope, sensitivity (F-006 scope-change door) | F-006 rights; Aud if a version is open | not Aud (`change_in_progress`) | FR-020, FR-033 |
| Retire | U; current approved version; no open version | open or never approved (`not_retirable`) | FR-021 |
| Any change on a `discarded`-status position | owner only | (`not_allowed`) | P-04 |
| Delete anything | nobody | (`not_allowed`; no delete door exists) | FR-009 |

`change_in_progress` always carries the one message "This position has a change in progress. Ask the position owner."
and nothing else (FR-033).

## 6. Identifier lists (one spelling everywhere)

- **Problem types** (F-006's, reused): `bad_request` 400, `not_signed_in` 401, `not_allowed` 403, `not_found` 404,
  `conflict` 412, `throttled` 429, `unavailable` / `log_unavailable` / `outcome_unknown` 503. **New**: `refused`
  409, a business-rule refusal with a `reason` (below). Not an access refusal, so never 403.
- **Refusal reasons on 409 `refused` (new)**: `own_draft` (existing F-006 value, reused), `not_named_approver`,
  `approver_not_eligible`, `approver_is_self`, `approver_still_eligible`, `content_changed`, `stale_submission`,
  `version_open`, `version_in_review`, `version_locked`, `change_in_progress`, `not_retirable`, `retired`,
  `role_side_mismatch`.
- **400 `bad_request` cases (field named, never the value)**: a missing or empty required field (for example `role`
  on a person link, `comment` on a return); `link_target_not_found` (a link target or issue the caller may not open,
  one body with a missing id, field `links`, `issue`, `person`, `interaction` or `position`).
- **Mock rules (new)**: RS-20 draft audience, RS-21 locked and in-review content, RS-22 bound position actions, RS-23
  change blocked outside the audience, RS-24 one open version and unique approved numbers. (RS-01 to RS-19 exist.)
- **Fault modes** (F-002's, reused): `down`, `slow`, `throttled`, `bad_data`, `duplicate`.
- **Position events**: §1.5.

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
| `tests/unit/assistant-seed.test.ts` L374–398 (T-PACK-05), L130 | no seeded `currentApprovedVersion`; issue canary in `description` | **changed**: F-022 seeds approved versions; T-PACK-05 re-pointed to SCK-07 (CR-F022-04) |
| `tests/contract/assistant-answer-key.test.ts` L67–69 | current-approved-version rule | re-run with SCK-07 |
| `tests/unit/records-seed-counts.test.ts` L40–72 | kind × scope × sensitivity, canaries | re-run; new items add, never remove |
| `tests/unit/framework-pack-items.test.ts` L22, L35, L40; `design-system-pack.test.ts` L87, L261, L344 | issue counts | re-run; counts only grow |
| `tests/support/access-scripted-run.ts` L108–122; `tests/system/record-cursor.test.ts` L24, L41; `request-id-path.test.ts` L48, L54; `record-door-problems.test.ts` L30; `tests/e2e/framework-accessibility.spec.ts` L167 | bulk issue titles and 101 count | unchanged |
| `tests/e2e/framework-record-page.spec.ts` L28, L168; `tests/system/record-doors.test.ts` L233; `tests/helpers/started-system.ts` L318 | seeded issue rows | unchanged |
| `tests/support/scope-change-fixtures.ts` L45 and the scope-change tests | positions and versions | updated for `authors` and the RS-23 block |
| `tests/support/records-samples.ts` L20, L22 | "Synthetic issue", "Synthetic position" | unchanged |
| `tests/integration/records-canary.test.ts` L9 | search over `srih_positionversion` | re-run with RS-20 |

No test asserts `positionType === "policy"` (**Observed**).

## 9. Seeded cases (FR-030) — what the generator adds

The case list is FR-030 items 1–10, generated from `data/synthetic/config/message-library-plan.json`. People only from
the cast; hub users from `generated/seeded-hub-users.json`. Key items: the storyline A **pricing position**
(versions 1–3 approved, version 4 `in-review` with real changes, named approver `SEED-USER-005` who is not an author;
the one position awaiting approval, SYN 9.4); two Approvers who may open it (one named) and one who may not (a third
Approver persona is added to the access settings seed only if the two existing ones cannot cover the case; DEC-F022-04);
the cases marked "(test)" are inputs only, created through the hub by the test.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/022-issues-positions-and-message/spec.md` | G2-approved | `a09a91dedfbf` |
| `specs/022-issues-positions-and-message/research.md` | this stage | see G3 pack |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `packages/canonical-model/schemas/*.schema.json` (observed) | F-005 | not hashed |
