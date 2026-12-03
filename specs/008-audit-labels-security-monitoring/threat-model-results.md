# Threat model results — F-008 (T118)

**Ready for review.** One row for each threat of `threat-model.md`. **Pass** means the stated refusal or result was observed by a caller in the implement session of 2026-12-02, against mocks and in-memory stores (early warning, NFR-INT-11). **Held** names what is missing. Nothing is marked pass that was not run.

## Security threats

| ID | Result | Test (file) |
|---|---|---|
| T-BFF-01 | **Pass** | A body with `user` is 400 and nothing is recorded; the stored requester is the token's directory id: `tests/contract/elevation-api-contract.test.ts` |
| T-BFF-02 | **Pass** | A caller without the support role is 403, nothing recorded, and one `access.denied` event whose detail is `door=bff;requestId=<correlation id>`: same file |
| T-BFF-03 | **Pass** (support administrator and a caller with no role; no separate hub administrator persona exists yet, F-006) | Report: 403 and logged; another person's request: 404 with the same body as a request that does not exist: same file |
| T-BFF-04 | **Pass** | 429 with `Retry-After` past the per-caller limit, other callers unaffected, allowed again after the window; a body over 4 KB is 413 and nothing is stored: same file |
| T-PAM-01 | **Pass** | With the tool's own check off, a support-group member, a member of both groups, the requester and an outsider each give `approval_refused_by_hub`, no access, one event: `tests/integration/elevation-approvals.test.ts`; rules in `tests/unit/approval-check.test.ts` |
| T-PAM-02 | **Pass** | Approvals at minutes 60 and 61 give no access; one at minute 50 runs 50 to 110; one at minute 59 runs 59 to 119 and no further: `elevation-approvals.test.ts` |
| T-PAM-03 | **Pass** | With `removal_fails` the check answers no at the approved end and `removal_failed` is sent: `tests/integration/elevation-lifecycle.test.ts` |
| T-PAM-04 | **Residual** (accepted by the security lead at G3; P-10 needs the client's confirmation before live) | Review at F-009 |
| T-PAM-05 | **Pass** | A request made in the tool gives one `step=unmatched` event, no hub record and no access; a second read adds nothing: `tests/integration/pam-attempts-cursors.test.ts`. That a cursor follows the recorded order, not time, is shown in `tests/contract/privileged-access-mock-contract.test.ts` |
| T-PAM-06 | **Pass** | An approval the tool took inside the window, read by the hub at minute 61, is refused `approval_after_lapse`; the tool's timestamp is kept as evidence: `elevation-approvals.test.ts` |
| T-PAM-07 | **Pass** (Proposed feature, needs CR-F008-04 before live) | Each refused attempt gives one `access.denied` event with `action=approve_elevation;refusal=<code>`; a second read adds none: `pam-attempts-cursors.test.ts` |
| T-EVT-01 | **Pass** | The builder refuses an unknown key, free text and `reason=`: `tests/unit/security-event.test.ts`; no event or log holds the reason: `elevation-lifecycle.test.ts`, `tests/integration/observability.test.ts`; the mock's received fields hold only `security`: `mock-conformance.test.ts` |
| T-EVT-02 | **Pass** | 30-minute outage, received equals sent: `tests/integration/security-event-dispatch.test.ts`; elevation with the monitoring mock down, every event arrives once after recovery: `elevation-lifecycle.test.ts` |
| T-EVT-03 | **Pass** | Duplicate mode stores each event once: `security-event-dispatch.test.ts`, `connector-faults.test.ts` |
| T-EVT-04 | **Pass** for CON-13 and CON-14 | A processing location other than Australia cannot be enabled and no call is made: `tests/integration/connector-modes-and-classes.test.ts` |
| T-C12-01 | **Pass** in simulation | CON-12 names only its approved scopes (two application audit-read scopes, no `Sites.Selected`); label calls are delegated and one with no user token is refused before any call and the mock saw none: `tests/integration/audit-labels.test.ts` (decision 3); `check_graph_scopes.py`: 0 problems. The register entries are a person's to approve |
| T-C12-02 | **Pass** in simulation | A label not on the sensitivity or retention list is refused before any call and the document is unchanged; a retention label that declares a record is refused at settings load: `tests/unit/label-mapping.test.ts`, `audit-labels.test.ts` (TS-LBL-03); the monthly call cap refuses a call before it is sent |
| T-C12-03 | **Pass** in simulation | Each audit event read is queued once and the dispatch job sends it once to the monitoring mock; a duplicate record is taken once; a malformed one is rejected whole: `audit-labels.test.ts` (TS-AUD-03, TS-AUD-04) |
| T-STO-01 | **Pass** against the in-memory store and against the Dataverse adapter over the records mock: the mock answers 403 to a change or a delete on `srih_elevationrequests` and `srih_elevationsteps` and the rows are unchanged (`tests/integration/dataverse-adapters.test.ts`, RS-14; mock's copy of the role, so early warning, NFR-INT-11) | PUT, PATCH, DELETE are 405 with `Allow: GET`, each logged with `action=modify_elevation_record`, and the request is unchanged afterwards: `elevation-api-contract.test.ts`; the store has no update or delete: `tests/unit/audit-store-append-only.test.ts` |
| T-STO-03 | **Pass** against the in-memory outbox and the Dataverse outbox adapter over the records mock | An update of `event` or `eventKey` is refused before it is sent, and the mock answers 403 to a direct change of `srih_event` or a delete: `audit-store-append-only.test.ts`, `dataverse-adapters.test.ts` |
| T-STO-04 | **Pass** against the in-memory cursor store and the Dataverse cursor adapter over the records mock | An update that carries `feed` is refused before it is sent, and the mock answers 403 to a direct change of `srih_feed` or a delete; a failed read leaves the cursor unchanged: `audit-store-append-only.test.ts`, `dataverse-adapters.test.ts`, `pam-attempts-cursors.test.ts` |
| T-STO-02 | **Residual** (platform administrator; proven only at the client) | None |
| T-CFG-01 | **Pass** | A setting that is present but wrong stops start and names the field; an absent role list or maximum accepts nothing: `tests/unit/security-settings.test.ts`, `security-settings-roles.test.ts` |
| T-MCK-01 | **Pass** for all three mocks (`sys-010`, `sys-011`, `sys-012`) | A real-looking token is refused: `mock-conformance.test.ts`, `f008-security.test.ts` (T110); a target that refuses mock tokens is reported as unauthorised, and no product file holds a mock token or imports `mocks/`: `tests/security/f008-boundary.test.ts` |
| T-MCK-02 | **Pass** for CON-12, CON-13 and CON-14 | Live is refused in developer and simulation: `connector-modes-and-classes.test.ts`; a live value in the settings is refused: `security-settings.test.ts`; live refused on every path and audit events and elevation reasons never reach an AI target or a screen: `tests/security/f008-security.test.ts` (T110). **Not run**: the hook GTE-INT-01 |
| T-GEN-01 | **Pass** | `tests/unit/f008-pack.test.ts`, `tests/unit/name-safety.test.ts`, `tests/security/foundation-scan.test.ts` |

## Privacy threats

| ID | Result | Test (file) |
|---|---|---|
| P-01 | **Pass** | The `user` of every event is a directory identifier with no `@`: `tests/unit/security-event.test.ts` |
| P-02 | **Review item** | `privacy-assessment.md` section 5 |
| P-03 | **Pass** | No event, log or run-team message holds the reason: `elevation-lifecycle.test.ts`, `observability.test.ts`; `reason=` refused by the builder: `security-event.test.ts` |
| P-04 | **Review item** (G3, compliance owner) | None |
| P-05 | **Pass** | Report refused to non-reviewers: `elevation-api-contract.test.ts` |
| P-06 | **Pass** | The refused-attempt event holds the approver's directory id, the action and the code, and nothing else personal: `pam-attempts-cursors.test.ts` |
| P-07 | **Pass** | `door` and `requestId` are a call identifier only: `elevation-api-contract.test.ts` |

## Not covered in this run

The Dataverse rows of T-STO-01, T-STO-03 and T-STO-04 now pass against the records mock (CR-F008-03 approved; adapters T104 to T107 built; T124 done). The mock's rule RS-14 is a copy of the security role: it is early warning, and the real role is proven only by a person's sandbox run (UAT-014). The results above for CON-12 are against the mock (early warning, NFR-INT-11); real-service evidence is a person's sandbox run (`sandbox-handoff.md`).

## Sources used

| Path | Version | Hash (12) |
|---|---|---|
| `specs/008-audit-labels-security-monitoring/threat-model.md` | G3 draft | `9cedbd2b5731` |
| `specs/008-audit-labels-security-monitoring/spec.md` | G2 approved | `a94371522242` |
