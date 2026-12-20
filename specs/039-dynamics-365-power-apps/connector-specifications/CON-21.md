# Connector specification (D11) — CON-21 Power Pages

**Ready for review.** Proposal for G3, 2026-12-18. `connectors/power-pages/SPEC.md` will point here.

## 1. Identity

| Field | Value |
|---|---|
| Connector name | Power Pages (read submissions from an existing site) |
| Connector ID | `CON-21` |
| Target system | `SYS-019` |
| Wave | 3 |
| Mock service | Portal site mock, `mock-specifications/portal-site-mock.md` |
| Acts as | **The service** (SIM 3.2: scheduled reads with no user present). Permission: an application user with a custom role granting **Read** at Organisation level on the one submission table, and nothing else (ADR-F039-02) [Confirm role names]. The catalogue owner lists it in the connector inventory with this reason (D19) |
| Owner | Architect; tech lead |
| Requirement IDs served | FR-007 to FR-016, FR-018, FR-034, FR-035; IT-117, IT-127; NFR-INT-07, NFR-INT-13 |
| Live in release | none |
| Approvals for the target | None. Live refused |

## 2. Pattern and port

- Pattern: connector called by the background service (job `portal-submission-read`, no schedule). IA-01 row: "needs … application-only permission". IA-07: must not be lost, so a background run.
- Port: `PortalSubmissionsPort` 1.0.0 (`contracts/connector-ports.md`).
- Called by: the job, and tests.

## 3. Operations

| Operation | Direction | Target endpoint | Sync or async | Idempotent? |
|---|---|---|---|---|
| `readNewSubmissions` | read | `GET /api/data/v9.2/{CON21_SUBMISSION_ENTITY_SET}` (paged) | sync inside an async job run | yes: handed on once (the `HandedOnSubmissions` store) |
| `readSubmission` | read | `GET …({id})` | sync | yes |
| `health`, `capabilities` | — | — | sync | yes |

There is no write, reply or message to a submitter (FR-007, FR-009).

## 4. Authentication and permissions

| Identity used | Type | Permission or scope | Register entry |
|---|---|---|---|
| CON-21 service identity (simulated: identity mock client `srih-sim-portal-reader`) | application (client credentials) | Read on the submission table only (Dataverse custom security role) | Connector inventory D19 (catalogue owner). Not a Graph scope |

## 5. Data

| Canonical field | Data class | Sent to target? | Reason |
|---|---|---|---|
| Query, paging, request id | `general` | yes (query only) | Needed to read |
| Submission fields (data-model §3.2) | `public`, `general`, `general-personal` | No (read only) | Handed on only when the catalogue approves the class |

- Data classes approved (catalogue): **none**.
- Processing location: **not recorded** (placeholder). **Disabled in every mode** until OI-01.

## 6. Limits and behaviour

As CON-19 §6 (test-only, `CON21_*`), and in addition: **exactly once** by identifier (research R-09). A part failure returns what was read and records those identifiers. The next read hands on the rest.

## 7. Errors

As CON-19 §7, with these differences:
- 401 means CON-21's own token was refused: `unauthorised`, no retry.
- An item that fails the contract is `bad_data` for that item only. It is listed in `rejected`, not recorded, and the read goes on.

## 8. Modes

| Mode | Address | Data | Available? |
|---|---|---|---|
| simulated | `CON21_BASE_URL` (default `https://127.0.0.1:3465`, loopback only) | synthetic | Built. **Disabled while OI-01 is open** |
| sandbox | Evo-Sim Power Pages environment | synthetic | By a person, after OI-01 and the application user exist |
| live | — | real | Refused |

## 9. Tests

| Test | Simulated | Sandbox |
|---|---|---|
| Contract (parity) | T-CTR-02 | T-SBX-02 |
| Fault: five modes | T-FLT-06 to 10 | T-SBX-02 |
| Classification filter | T-DCF-02 | — |
| No item lost on failure | T-EXO-01, T-FLT-06 to 10 | — |
| One request identifier reaches the target's log | T-RID-02 | T-SBX-02 |
| Nothing written or sent to a submitter | T-MCK-08 | T-SBX-02 |
| Switch-over | T-IT117 | — |

## 10. What the simulation cannot prove

- The real table and column names of a client's site [Confirm with the site owner].
- That the custom role grants exactly Read on one table.
- Real throttling limits.
- A site whose submission table holds attachments (not copied).

## 11. Operations

- **Down**: the job's item stays `waiting` and nothing is lost: a read that stops part way returns what it read and records those identifiers, and a first page that fails is the failure itself. A person starts the job again; the next run hands on what was missed.
- **Disabled** (no approved class or no recorded Australian location): the run ends `failed` with category `forbidden`, the job's own result says `refusedBecause: location_not_approved`, no call is made, and `health()` gives `{unknown, disabled}`. The run history has no `refused` outcome for this: that outcome is F-012's, for a trigger the service refused.
- **No schedule**: the job's schedule is a first time in the year 2999, so it is never due. It is started by the `test-runner` caller or the job-control route.
- The handed-on store is in memory in this build (DEC-F039-07). A restart forgets it, so a later run would hand on everything again. A hosted store is decided before any hosted run.

## 12. Certification checklist

Same twelve items as the D11 template, all unticked (live is out of scope).

Certified by: ____  Date: ____
