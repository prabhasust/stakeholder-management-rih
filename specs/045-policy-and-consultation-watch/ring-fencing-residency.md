# Ring-fencing and residency assessment (D14): F-045

**Status**: Draft for the compliance owner (G3). Triggered by the spec flag "Adds a surface where a record can be seen:
Yes". Every surface below is added to the ring-fencing test pack (`tests/security/ring-fencing-surfaces.ts`,
`POLICY_WATCH_SURFACES`) and the canary sweep before the code gate (FR-005, `LATER_SURFACES_RULE`), and every record
door to the access probe (CR-F045-11). Mock evidence is early warning only (NFR-INT-11).

## 1. Surfaces added

| Surface | What can be seen | Who may see it | Control | Test |
|---|---|---|---|---|
| Watch list (`listWatchItems`, W1) | watch items, suggestion counts, receipt statuses, source health, organisation filter values | users with `view` on the item's scope and sensitivity | F-006 read as the user; counts and filter values only over openable rows | T-FENCE-01, T-LIST-01 |
| Watch item page (`getWatchItem`, W2) | item, suggestions, links, receipts | as above, and for each suggestion or link, `view` on the target | rule as the user; `pair-stricter` rows | T-FENCE-01, T-SUG-04 |
| Linked policy items on issue and person pages (`listLinkedWatchItems`, W5) | linked watch items | `view` on the issue or person and on each watch item | as above | T-FENCE-01, T-LNK-02 |
| Direct links `/policy-watch/<id>` | the page | as W2; a hidden item is 404 (same as missing) | F-006 | T-FENCE-01 |
| Access-log entries (FR-014) | who, when, what, no content | F-006 audit readers | F-006 | T-AUD-01 |
| Watch read identity (no user) | its own two tables | the job only | RS-W1 | T-SVC-01 |

Not added: search, report, export, notification, feed entry or AI source (A-04, A-05).

## 2. Scope and sensitivity

| Record | Scope | Sensitivity | Rule |
|---|---|---|---|
| Watch item | `policyWatch.itemScope` (simulation: `network`) | `policyWatch.itemSensitivity` (`general`) | Set at store, never changed (FR-005, Q3) |
| Issue link, decision | stricter of item and target | stricter | `pair-stricter` |
| Person link | stricter of item and person | stricter | `link-stricter` (F-014) |
| Receipt | the item's | the item's | `parent` |
| Read position | item scope | `general` | own |

Fail closed: an unreadable scope or sensitivity is treated as the most restrictive (P7); a missing setting stops the
watch read (no item stored without scope) and the job reports `bad_data`.

## 3. Residency

| Component | Location | In Australia? |
|---|---|---|
| BFF doors, background job | existing services; workstation and CI now; UST Azure Australian region when hosted (F-011) | Yes |
| Five tables | records mock now; Dataverse in the client's Australian environment later (NFR-ARC-02) | Yes |
| Feeds and portal mocks | loopback | Yes (synthetic) |
| Real public sources and portals | not in scope; location unknown (OI-03, OI-F045-SRC); refused unless recorded Australia (F-037 FR-018) | Not recorded |

`python3 governance/scripts/check_residency.py` is the check (result in `plan.md`).

## 4. Findings

No surface is visible to a user outside the item's scope or clearance in the design; the Retail-facing probe identity
and the no-role users see nothing (US1-7). Condition: simulated evidence only.

## Sources used

See `plan.md` "Sources used".
