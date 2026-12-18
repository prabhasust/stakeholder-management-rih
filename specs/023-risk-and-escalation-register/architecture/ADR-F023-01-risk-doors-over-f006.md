# ADR-F023-01 — Risk doors in the backend-for-frontend over F-006

**Status**: Proposed (G3). **Owner**: architect. **Source**: FR-001 to FR-025; research R-01, R-11.

## Context
The risk register needs lists, a matrix, a page and writes that apply escalation, owner and matrix rules on top of
F-006's access decision. F-013's generic record doors are read-only and know nothing of bands or escalation.

## Decision
One contract, `contracts/risk-bff.openapi.yaml` (19 operations), served by `services/bff`. Layers (BE-03):
`api/risk-doors.ts`, `api/risk-write-doors.ts`, `api/risk-escalation-doors.ts`, `api/risk-settings-doors.ts` (HTTP and
input limits) → `risks/*` (domain rules, no vendor import) → F-006 `access-reads.ts` / `access-changes.ts` → CON-08.
Routes are classified `risk-read` / `risk-write` in `server.ts` beside F-014's `register-read` / `register-write`, and
every operation is listed in a `BUILT_RISK_DOORS` list checked by the door inventory. Lists, matrix counts and order are
worked out in the backend over at most 1,000 visible matching risks read as the user (R-11).

## Consequences
- One access path for every risk surface (P7); the probe and canary sweep reach every read door.
- The 1,000-risk cap is carried to F-036 for larger volumes; the reply says `complete: false` beyond it.
- F-013's conventions, cursor and messages are reused unchanged (P3).

## Alternatives
Generic doors (cannot apply the rules); store aggregates for counts (no port operation; the count-only service identity
must not serve user-facing counts, P6).
