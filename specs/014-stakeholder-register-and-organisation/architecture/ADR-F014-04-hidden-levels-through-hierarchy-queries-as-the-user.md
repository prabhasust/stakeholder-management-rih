# ADR-F014-04 — Hidden levels through the store's hierarchy queries, run as the user

**Status**: Proposed (G3). **Owner**: architect; security lead consulted. **Source**: FR-008, FR-018 to FR-020;
G2 decisions 2 and 3; spec feedback 1 item 6; research R-07.

## Context
A visible unit under a hidden organisation must appear under its nearest visible ancestor, with nothing that reveals
the hidden level (FR-020), and the duplicate check's "top organisation" is worked out over the same visible
hierarchy (FR-008). Walking up through the hidden organisation needs its parent, which the user may not read, and P6
allows no service-identity read of business content.

## Decision
Use the store's hierarchy queries **as the signed-in user** (`listAbove`, `listUnder`; CR-F014-01 part E). The result
holds only rows the user may read, including visible ancestors above a hidden one (**Inferred** vendor behaviour,
OI-F014-01). One module, `services/bff/src/register/visible-organisation.ts`, turns every organisation reference into
the nearest visible organisation or `null`; no raw `parentOrganisation` or person `organisation` id leaves the backend
(also for F-013's doors, CR-F014-05 part A).

## Options
1. **Hierarchy queries as the user (chosen)**.
2. A stored ancestor path on each organisation: a move must rewrite descendants the mover may not open.
3. A service-identity structure read: not a P6 use; needs a constitution amendment.

Every organisation id taken from a **request** is first read as the user, and a hidden id is treated exactly like an
unknown id (data-model §4 `requestedOrganisation`): no hierarchy query is run on it, the duplicate check does no
"same organisation" matching for it, and the person and organisation write doors answer 400 with one body for hidden
and missing. So a caller cannot use a hidden id they hold to learn that it exists or where it sits (threat T-19).

## Consequences
**One fallback, the most restrictive (plan feedback 1 item 8):** until OI-F014-01 confirms that the vendor operators
return visible ancestors above a hidden row, the connector refuses the hierarchy queries outside simulated mode, and
every door that calls `listAbove` or `listUnder` answers 503 with the standard body: the tree and duplicate doors
and (plan feedback 2 item 3) the organisation page roll-up (`getOrganisationRecord`), `listOrganisationPeople` and
the `listStakeholders` `organisation` filter (TS-24 non-simulated check); any other organisation reference the user may not
open is shown as `null`. If OI-F014-01 finds the operators do not trim this way, that stays so and R-07 is reopened
before G5. The doors never under-report as if it were the truth, and never over-reveal (rows come only from the
user's reads). The same fallback is in CR-F014-01, `ring-fencing-residency.md` point 5 and OI-F014-01. The mock
models the intended behaviour and is early warning only (P18).
