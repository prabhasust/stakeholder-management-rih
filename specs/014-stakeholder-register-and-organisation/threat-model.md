# Threat model (D04) — F-014

**Ready for review.** Drafted by the agent; the security lead reviews (GTE-SEC-03). STRIDE per element and trust
boundary; LINDDUN per new data flow. Every control names its test (`test-strategy.md`), whose pass and fail criteria
are there.

## Elements and trust boundaries

| Element | Boundary crossed |
|---|---|
| E1 Register screens (`apps/web/src/features/register/*`) | browser ↔ backend (B1) |
| E2 Register doors (`services/bff/src/api/register-doors.ts`) | B1; backend ↔ CON-08 as the user (B2) |
| E3 Visible-organisation and hierarchy logic (`register/visible-organisation.ts`) | B2 |
| E4 Duplicate check (`register/duplicates.ts`) | B1, B2 |
| E5 Owner change sets (`register/owners.ts`) | B2 |
| E6 Internal-people sync (`directory-access/internal-people-sync.ts`) | backend ↔ CON-01 as the service (B3); backend ↔ CON-08 as the directory-sync identity (B4) |
| E7 CON-08 and records mock changes (CR-F014-01), new persona, audit call context and `records-audit` (contract tests only) | B2, B4 |
| E8 Pack, seeds and register answer key | build time only |
| E9 Shell routing (CR-F014-03) | browser |

## STRIDE

| ID | Element | Threat | Control | Test |
|---|---|---|---|---|
| T-01 | E2 | **Information disclosure**: a hidden record reaches a list, total, filter value, card or page | F-006 read sequence on every door; second check per row; counts over visible rows only | TS-04, TS-05, TS-03 |
| T-02 | E3 | **Information disclosure**: a hidden organisation is revealed by a parent id, depth, gap, count or tree shape | hierarchy queries as the user; `visible-organisation.ts` maps every reference; no depth or count in any view; F-013 doors routed through it (CR-F014-05) | TS-24 |
| T-03 | E4, E3 | **Information disclosure**: the duplicate reply differs because a hidden match exists (body, status, headers); or a caller sends the id of a hidden organisation or unit (in `checkDuplicates`, `createPerson`, `updatePerson`) with a name known to exist, and a match or a different refusal tells them the hidden unit exists and where it sits | only the user's own reads; same reply shape for "none visible"; every organisation id from a request is first read as the user and a hidden id is treated exactly like an unknown id (data-model §4): no "same organisation" matching and no hierarchy query for it, a duplicate reply identical to an unknown id's, and a 400 naming `organisation` with one body for hidden and missing | TS-12, TS-24 |
| T-04 | E4 | **Information disclosure (timing)**: a hidden match makes the reply slower | the store trims hidden rows before returning; no extra work is done per hidden row in the backend. Residual risk accepted for review (no padding; **Proposal**) | TS-12 measures that no extra store call is made when a hidden match exists |
| T-05 | E2, E5 | **Elevation**: an Engager reassigns a primary owner, or a secondary owner uses "own" rights | `mayChangePrimaryOwner` from F-006's matrix; `responsiblePerson` = primary only | TS-15, TS-17 |
| T-06 | E5 | **Tampering**: two saves leave two primaries or none | one change set on the stakeholder's version | TS-16 |
| T-07 | E2 | **Spoofing/Elevation**: role, scope or owner sent in a body is trusted | identity and roles only from the token (BE-09); `scope` limited to the user's scopes; `additionalProperties: false` | TS-09, TS-01 |
| T-08 | E2 | **Elevation**: a user writes an internal person | CR-F014-04 `directory_owned` in F-006; domain refusal | TS-14 |
| T-09 | E6/E7 | **Elevation**: the directory-sync identity writes anything else, or a user borrows it | separate call context type; RS-18 in the mock; real security role (OI-F014-04); refused to user tokens | TS-32 |
| T-10 | E6 | **Tampering**: bad directory data writes junk or overwrites a person | CON-01 contract validation (`bad_data` → run failed, nothing written); the upsert changes directory fields only; `personType`, scope, level and pair never change (RS-18) | TS-32, TS-33 |
| T-11 | E6 | **Information disclosure**: the sync logs people's names or ids | counts-only log lines (F-009 P-01 rule) | TS-33 |
| T-12 | E2 | **Repudiation**: a primary-owner change or confirmation without who and when | change history values (CR-F014-01 B), proved by the CON-08 history-values contract test; F-006 change log before the store call | TS-15, TS-28 |
| T-13 | E2 | **Denial of service**: an unbounded tree, people list, organisation roll-up or Roles seen read | paged doors (≤ 100); `whereIn` ≤ 100; `TreeView` ≤ 500 nodes in total (ancestors and descendants), filled breadth first, with `truncated: true` when visible descendants were left out (the screen then offers the people list and each child's own tree); organisation roll-up ≤ 3 pages of 100 people with `rollUpComplete: false` beyond; rate limit | TS-01, TS-22, TS-39 |
| T-14 | E2 | **Tampering**: a replayed `Idempotency-Key` gets a kept reply after access changed | F-006 decide-before-replay (P7 kept-reply rule) | TS-13, F-006 suite |
| T-15 | E1 | **Information disclosure**: keyword or filter in the address or browser storage | POST search; view state in memory (F-013) | TS-36, TS-43 |
| T-16 | E9 | **Elevation**: a sub-path route opens a page a role may not see | `decideRoute` keeps role hiding for sub-paths; every door decides again | TS-36 |
| T-17 | E8 | **Information disclosure**: a real name or real contact in the pack | cast-only people; name screening; safety checks; WVR-002 log | TS-37 |
| T-18 | E7 | **Spoofing**: the new persona is accepted outside simulated mode | persona accepted in simulated mode only (as the existing service persona) | TS-32 |
| T-19 | E3, E4, E2 | **Information disclosure (existence and placement oracle)**: an organisation id taken from a request (duplicate check, person create and update, organisation create and move, list filter) is used for a hierarchy query or matching although the user may not open it | `requestedOrganisation` reads every request id as the user first (one store call whatever the id); a hidden id becomes `unknown`, exactly as a missing one; no hierarchy query on `unknown` (data-model §4; ADR-F014-04) | TS-12, TS-24 |
| T-20 | E2 | **Elevation**: a user who is not a hub administrator writes configuration through the reference-value doors (`addReferenceValue`, `changeReferenceValue`), adding, renaming or retiring a group, role or classification | F-006 `create` and `edit` on class `configuration`, held only by `hub_administrator`; decided before the store call; the mock's copy of the rule as early warning | TS-29 |
| T-21 | E2 | **Information disclosure**: the raw change history (class `security`) shown to a business user | no register door returns the raw history (the history door was removed from F-014, plan feedback 2 item 1; the door inventory lists no history route); business views carry ended assignments and the stored earlier name only (DEC-F014-13). **Enforced by design, not only by "no door calls it"** (plan feedback 3): CON-08 fills `changes` only for an `AuditCallContext` (private mark, never given to any user route, CR-F014-01 part B); with a user's context `readChangeHistory` returns action, user and time only, so F-006's `access-reads.readChangeHistory` cannot pass values on whatever door calls it later; the mock's copy, RS-19, returns `changes` only to `records-audit` and to no persona; the audited values are read only by the CON-08 history-values contract test, as the audit call context | TS-02, TS-15, TS-25, TS-44 |
| T-22 | E2, E5 | **Elevation**: a user without the edit-by-scope right creates a stakeholder owned by someone else (and so cannot then edit it, or hands "own" rights to another) | naming anyone but oneself as primary owner at create needs the same `edit` grant with condition `any` as `changePrimaryOwner` (DEC-F014-12); otherwise `primary_owner_by_scope_only`, nothing created | TS-18 |
| T-23 | E7 | **Elevation/Spoofing**: a user route, or a user token, obtains the audit call context or presents `records-audit` and so reads class `security` values | `AuditCallContext` has its own private mark, made only by `createAuditCallContext`, which is exported only from the test-support entry point `connectors/record-store/testing/audit-call-context.ts` (never from `connectors/record-store/index.ts`); no module reachable by imports from any file under `services/bff/src` or `apps/web/src` is that entry point (a transitive check, G3 record); it offers the history read only; RS-19: `records-audit` refused on user routes and on every other operation, simulated only, and it proves itself with the same run-bound, simulated-only token as the existing service persona and `records-directory-sync`, so a static mock token cannot present it; outside simulated mode the connector answers `unavailable` (CR-F014-01 part B) | TS-44 |

## LINDDUN (new flows)

| ID | Flow | Threat | Control | Test |
|---|---|---|---|---|
| P-01 | Links → Roles seen | **Identifying/profiling**: a summary of a named person's roles | work roles only, from links the viewer may open; no score or rank; D12 decides whether this is profiling (REG-004) | TS-20; `privacy-assessment.md` |
| P-02 | Save → duplicate check | **Linking**: matching people across organisations | match only on work email and name within a visible top organisation; nothing stored | TS-12 |
| P-03 | Directory → internal people | **Data minimisation**: more than work details copied | only name, title, unit, work email, work phone (FR-023); no personal contact (DC-06) | TS-31 |
| P-04 | Owner changes → history | **Detecting**: who owned whom over time, and who changed it | the raw history (who changed it, when, earlier and new values) is class `security` and is returned by no F-014 door (DEC-F014-13; plan feedback 2 item 1: the compliance reviewer's read is designed with F-006 under OI-F014-08), and the values are filled only for the audit call context, never on a user's call (plan feedback 3; T-21); business users who may open the stakeholder see only the assignments (who owned it, start and end, class general-personal) and an organisation's latest earlier name (class public) | TS-15, TS-25, TS-05, TS-44 |
| P-05 | Internal people readable hub-wide | **Disclosure**: staff work details visible across scopes | G2 decision 1 (decided); `general` only; directory fields only | TS-31 |

## Residual risks for the security lead

- R-T04: duplicate-check timing (T-04) is not padded; the plan proposes accepting it because the store trims before
  returning (DEC-F014-08). Not accepted by plan feedback 1: it is the security lead's call, open item OI-F014-09,
  due before G5.
- R-T09: RS-18 in the mock is early warning; the real store's refusal is sandbox evidence (OI-F014-04).
- R-T02: the hidden-level behaviour depends on vendor hierarchy-query trimming (OI-F014-01). Until it is confirmed every
  door that calls `listAbove` or `listUnder` (tree, duplicate check, organisation page roll-up, organisation people,
  the list's organisation filter) answers 503 outside simulated mode (CR-F014-01; plan feedback 2 item 3), so
  nothing is revealed or under-reported (TS-24 non-simulated check).
