# Ring-fencing and residency assessment (D14): Outlook Mail and Calendar Connectors (F-017)

**Ready for review (G3). Read-only assessment drafted for the compliance owner.**

## 1. New places a record can be seen, sent or stored

| Place | What appears | Who can reach it | Rule applied |
|---|---|---|---|
| `MailPort.readSavedMessage`, `readAttachment` | One saved message and its file attachments | The signed-in owner of the mailbox only | Own mailbox (`/me`); one `not_found` for missing and hidden |
| `CalendarPort.listEvents`, `readEvent`, `readChanges` | The user's own events, never privacy-marked ones | The signed-in, opted-in owner only | Own calendar; privacy-marking skip; opt-in refusal |
| `CalendarPort.takeNotification` | A subscription reference, change type and event reference | The caller (F-018) only, after the client-state check | No content (P-02) |
| Connector diagnostics, mock request logs and status views | Operation, outcome, counts, field names and classes | Developers in simulated mode | No content (FR-023, P-04) |
| Seeds and answer key | Synthetic mail and events, plants, canaries | Repository readers | Synthetic only; answer key never loaded |

No screen, search, report, export or AI source is added; F-018 shows capture items and does its own assessment.

## 2. Ring-fencing

- A mailbox or calendar is not ring-fenced by Outlook (A-04); a user sees their own only, whatever their scope. Scope and sensitivity on seed items are the expected values F-018 will assign, recorded for its tests.
- Canaries sit only in ring-fenced (Retail-facing) items (A-08); T-CAN-01 checks no other user receives them.
- The mail and calendar reads join the ring-fencing test pack: five new probe sub-doors under `connector-endpoints` (`mail-message`, `mail-attachment`, `calendar-events`, `calendar-event`, `calendar-changes`), run by `npm run probe` (FR-024, T-RFP-01). **Simulated early warning only** (CF-21, GTE-RF-01 `not_built` for real evidence).

## 3. Residency

| Component | Data classes | Location | In Australia? |
|---|---|---|---|
| CON-02, CON-03, BFF gateways | general to sensitive (mail), to general-personal (calendar), in transit | Workstation / CI now; UST Azure Australian region when hosted (F-011) | Yes |
| SYS-002, SYS-021 (sandbox) | as catalogue | `<confirm tenant location; must be Australia>` (**Observed**, `check_residency.py`: "processing location not recorded") | **Not recorded** (OI-03); the connectors cannot be enabled outside simulated mode until it is `Australia` |
| Mail and calendar mocks | synthetic | Loopback | Yes (no hub data) |
| Build-time content writer (coding agent) | synthetic | Outside Australia | No; covered by WVR-002, no hub data |

## 4. Findings

| ID | Finding | Owner |
|---|---|---|
| RF-01 | SYS-002 and SYS-021 residency not recorded | Architect (catalogue owner), before sandbox use (OI-03) |
| RF-02 | Real-platform evidence that delegated tokens reach only the user's own mailbox and calendar is sandbox-only | Security lead (person runs T-PAR-01) |
| RF-03 | IT-06 restricted letter by mail cannot be met while Q3 stands | Catalogue owner, product owner (OI-09) |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/017-outlook-mail-and-calendar/spec.md` | G2-approved | `fe2a8e593cfb` |
| `governance/semantics/integration-catalogue.yaml` | 2.7.0 | `1b2e5801a998` |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
