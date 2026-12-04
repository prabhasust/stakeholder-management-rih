# Ring-fencing and residency assessment (D14) — F-013

**Needs input.** Drafted by the agent for the compliance owner, who decides whether REG-001 (ring-fencing on new
surfaces) and REG-003 (opinion fields masked) apply and how (spec governance flags). Read-only assessment; it changes
no access rule. Early warning only in simulated mode (NFR-INT-11).

## New surfaces where a record can be seen

| Surface | Role and action | Scope and sensitivity | Column security | Logged | Probe |
|---|---|---|---|---|---|
| `GET /api/v1/records/{table}` (list) | F-006 role step: `view` on the table's kind class | store as the user (RS-09) + hub second check `canSee` per row | hidden fields `null`, named in `maskedFields`; filter or sort on a hidden field refused | F-006 `logReturnedRows`: one entry per request for restricted, ring-fenced or opinion-field rows; fail closed `log_unavailable` | `records-interface` |
| `GET /api/v1/records/{table}/{id}` (one record) | as above | as above; refused = missing (AM-04) | as above | as above; refusals logged alike | `records-interface` |
| `POST /api/v1/records/{table}/search` | `view` on business | as above; count of visible hits only; cursor dropped when a hit was dropped | hidden columns never searched (RS-10) | as above | `records-interface` |
| List, record page and search building blocks (web) | show `allowedActions` only | show only what the doors returned; no scope shown (FS §9.6) | `MaskedValue` | — (backend logs) | via the doors |
| Proving page (simulated builds only, DEC-F013-02) | as the doors | as the doors | as the doors | as the doors | via the doors |

Rule applied: one access rule on every surface (P7). F-013 adds no rule; every decision is F-006's merged code.
Ring-fencing is not weakened: no door bypasses F-006; no cache of records; no export (F-027, F-030, F-033 carry
exports, FE-18).

## Not new surfaces

F-008's elevation routes (DEC-F013-03) are mounted, not changed; their access design is F-008's. The test-only
proving door exists only in test runs (DEC-F013-01).

## Residency

| Component | Where it runs in F-013 | Data | In Australia? |
|---|---|---|---|
| Web app building blocks | developer workstation browser, loopback | synthetic | Yes (local); hosted: F-011, Australian region |
| Backend read doors | loopback; hosted: F-011 | synthetic | Yes (local) |
| Records mock | loopback | synthetic | Yes (local) |
| Dataverse (sandbox, by a person) | SYS-006 catalogue residency | synthetic in UST tenant | per catalogue (Australia) |
| Answer key, pack | repository | synthetic | n/a (not hub data) |

No new region, service, SaaS product or model. Nothing is sent outside the organisation (P19).

## For the compliance owner

1. Confirm the three doors are added to the ring-fencing test pack (NFR-RF-04) through the probe registration.
2. Decide REG-001 and REG-003 applicability for these surfaces.
3. Note FS-ACC-08's "[Confirm platform read-audit coverage]" for General reads remains with F-006 and F-008.

## Sources used

As `plan.md` "Sources used" (path, version and SHA-256 of every source this artifact cites).
