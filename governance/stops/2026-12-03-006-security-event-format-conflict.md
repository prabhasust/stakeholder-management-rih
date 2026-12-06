# Stop note and conflict report — F-006 implement: F-006's security event does not fit F-008's merged event builder

**Blocked**

(G01 stop note and G02 conflict report in one file. Evidence is **Observed** in this run, 2026-12-03, unless marked **Inferred**.)

## What I was doing
`/speckit-implement` for F-006 (`specs/006-access-model/`), branch `sdd/F-006`. G4 check passed (`check_gate.py --feature 006 --gate G4`: `GATE CHECK PASSED`, waiver WVR-001 noted). I ran T001's read-only precondition checks. T001 (e) asks whether F-008's merged code "still has the shapes this task list builds on". The two named shapes match (below), but reading the builder behind `enqueueSecurityEvent` shows that **the event F-006 is planned to send would be refused by it**. No file was edited before this stop, other than this note and one line in `governance/open-items.md`.

## T001 findings (for T002's note when work restarts)
| Check | Result |
|---|---|
| (a) G4 gate | `GATE CHECK PASSED` |
| (b) `npm ci`, `npm run build` | both exit 0; `package.json` adds nothing beyond the plan's list (F-006 adds no dependency) |
| (c) `.dependency-cruiser.cjs` rule `access-model-imports-only-canonical-model` | **absent** — open for the tech lead; T004's test enforces it meanwhile |
| (d) F-010's `services/bff/src/auth/hub-roles.ts` or setting `identity.hubGroupRoles` | **absent** on this branch — no stop |
| (e) `enqueueSecurityEvent(outbox, clock, eventKey, input)` in `packages/security-domain/src/events/outbox.ts:20`, builder accepting only the ten SIM 5.2 types (`security-event.ts:21-24`); end early "only the requester" (`elevation/end-early.ts:18`) | shapes **match**; but see the conflict below |

## The conflict (G02: both sources quoted)

**Source 1 — F-006, approved at G3/G4.** `specs/006-access-model/data-model.md` §9 and `contracts/access-model-port.md` §5:
> `result: "allowed" | "refused";`
> `detail: string; // key=value pairs joined by ";": adminRole, door, requestId, count, repair (restore | map-repair-group)`
> `scope`, `sensitivity` — "of the record (single record) or empty (several)"
> `user` — "the user's sign-in name from the token (`preferred_username`)"
> `record` — "`{ table, id }` of the first record or setting key"; and AM-15 writes a bad table or id as `invalid:<length>`.
> "When F-008 merges, its declaration replaces this one (DEC-F006-06)"; the product sender is "an adapter over F-008's merged `enqueueSecurityEvent`" (P-A, tasks feedback 2 item 8).

**Source 2 — F-008, merged here and approved.** `specs/008-audit-labels-security-monitoring/data-model.md` §3 line 116 (detail grammar, R-10, P-F008-06), enforced by `packages/security-domain/src/events/security-event.ts` and by the SYS-011 mock against `contracts/security-monitoring-mock.openapi.yaml:304`:
> "`key ∈ {step, rows, adminRole, permissionTest, origin, auditId, flowId, action, refusal, door, requestId}` … an unknown key or free text is refused by the event builder before it reaches the outbox."
> `EVENT_RESULTS = ["allowed", "denied", "failed"]` (`security-event.ts:26`)
> `scope` must match `^[A-Za-z0-9:._-]{1,64}$`; `sensitivity` must be `general|sensitive|restricted` (empty is refused)
> `user` must match `^[A-Za-z0-9-]{1,64}$` — "no "@": never a work email address" (`security-event.ts:32`)
> `record.table` `^[a-z_]{1,64}$`, `record.id` `^[A-Za-z0-9-]{1,64}$` (`security-event.ts:34-35`)

The baseline (SIM §5.2, `integration-simulation-spec.md:358-371`) gives only an example with free-text `detail` and a sign-in-name `user`, so it settles neither side.

## What breaks, field by field
| # | F-006 plans | F-008's builder / mock contract | Effect |
|---|---|---|---|
| 1 | `count=<recordCount>` in **every** event's detail | `count` not an allowed key | **every** F-006 event refused |
| 2 | `repair=restore` / `repair=map-repair-group` on `admin.action` | `repair` not an allowed key; mock pattern also refuses it | repair event refused; T115/T116's `access_repair` alert can never fire |
| 3 | `result: refused` | `denied` | every refusal event refused |
| 4 | `scope`, `sensitivity` empty for several records | non-empty required | every multi-record event refused |
| 5 | `user` = `preferred_username` | no `@` allowed | refused whenever the sign-in name is a UPN (**Inferred**: the identity mock issues UPN-shaped names) |
| 6 | `record.id` `invalid:<length>`; a setting key such as `access.hiddenFields` as record id | `:` and `.` refused | refusal events for malformed ids and every settings-change event refused |
| 7 | door value `backend-for-frontend` (F-043 `DoorId`) | F-008 data-model lists door `bff` | accepted by the value pattern; a vocabulary mismatch only |

Under the approved design a rejected send is only a payload-free `event_send_failed` diagnostic (T013), so the build would pass while **no F-006 event ever reached the outbox**: SC-016, T013, T066, T068, T085, T115 and T116 could not pass as written. Choosing either side changes an approved interface, which A1 and A4 rule 4 forbid me to do.

## Options
1. **F-006 adopts F-008's grammar (recommended).** Change F-006's data-model §9, port §5 and the wording of T013, T066, T085, T115 and T116: `result` `denied` for a refusal; the count as F-008's existing `rows=<n>`; a repair as F-008's existing `action=` key (e.g. `action=restore_settings`, `action=map_repair_group`) and the `access_repair` rule keyed on it; `user` the token's object id (`oid`); for several records, `scope` and `sensitivity` of the most restrictive record in the reply (a person must choose this rule); `record` for a malformed id and for a setting key needs a value inside F-008's patterns (e.g. `invalid-<length>`, setting key with `.` replaced). No change to F-008's merged code or contract except T116's already-planned rule enum. Needs a re-approval of F-006's G3/G4 for those documents.
2. **Widen F-008's grammar additively.** Add `count` and `repair` to `DETAIL_KEYS` and to the mock contract's pattern, add `refused` (or map it), allow empty scope and sensitivity, `@` in `user`, and `:`/`.` in `record`. Smaller change to F-006's documents, but it changes F-008's approved contract and builder well beyond T116's planned change, loosens checks F-008 chose deliberately (no email addresses leave the hub), and needs F-008's G3 re-approved.
3. **Mix:** additive keys `count` and `repair` in F-008 (option 2 for #1–#2 only), F-006 adapts for #3–#7 (option 1).

## Who decides
Tech lead and security lead (event format and what leaves the hub), with the architect for the F-008 contract. Product owner only if option 2 or 3 is chosen, since F-008's approved contract changes.

## What can run once decided
Nothing of F-006 depends on the outcome before Phase 2 T013; Phase 1, T005 to T012, T014 to T021, T023 and Phase 3 (T024 to T035) are unaffected. I stopped at once rather than build those, as A1 and G01 require; a person may say in the restart decision (G10) that the unaffected phases may proceed while this is decided.

## Last safe state
Commit `cc39da7` plus the working-tree files that were present at the start of this run (G3/G4 approvals, packs and review files; not mine). `npm run build` exits 0. Nothing in `tasks.md` is ticked by this run.
