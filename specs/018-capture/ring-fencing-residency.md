# Ring-fencing and residency assessment (D14) — F-018 Capture

**Ready for review** (drafted by the agent; the compliance owner and security lead decide).

## Surfaces added

Each surface joins `tests/security/ring-fencing-surfaces.ts` with `builtBy: "F-018"`, the access probe (door ids
below, CR-F018-06) and the canary sweep with an access plant (another user's capture item, CR-F018-07).

| Surface | Door | What it shows | Rule applied | Scope and sensitivity | Logged? | Probe door id | Test |
|---|---|---|---|---|---|---|---|
| Capture inbox | `listCaptureItems` | Own new items: type, title, date, marks | Capture right (FR-040); owner-only, `user eq me` (RS-21, F-006 owner rule) | Item carries `captureAccessOf` scope and level | Yes, if restricted or ring-fenced (FR-045), fail closed | `capture-items` | TS-18, TS-25, TS-29 |
| Review | `openCaptureItem` | Proposed fields, people matched now, attachments, marks | Owner-only; people only those the user may open; note text only with profile | As above; never pre-filled onto the interaction | Yes, as above; note text always logged | `capture-item` | TS-07, TS-20, TS-26 |
| Source | `getCaptureItemSource` | Live email or meeting, not kept | Owner-only; CON-02/CON-03 as the user, own mailbox and calendar; no read while opted out for matched items | — | Yes, as above | `capture-source` | TS-13, TS-37 |
| Count | `getCaptureCount` | Own new count | Owner-only | — | Yes, as above | `capture-count` | TS-18 |
| Header control | `getCaptureCount` | Own count | As count | — | As count | `capture-count` | TS-18 |
| Home card | `getCaptureCount` | Own count, link | As count | — | As count | `capture-count` | TS-18 |
| Timeline place "Save an email" | none (help text, link) | No records | — | — | No | — | TS-18 |
| "Already recorded" | `openCaptureItem`, `confirmCaptureItem` | Interaction id and owner name | Interaction read as the user (F-006); not openable = nothing shown | Interaction's own | As review | `capture-item` | TS-30 |
| Attachment status | `getMyAttachmentStatus` | Own waiting files of one interaction | Interaction readable first; owner-only waiting rows; others get an empty list | Waiting row by `captureAccessOf` | Yes, as above | `attachment-status` | TS-33 |
| Interaction documents | `listInteractionDocuments` | Labelled documents of the interaction | F-006 per document; hidden absent, not counted | Document = interaction's scope and level | Yes for restricted or ring-fenced | `interaction-documents` | TS-31 |
| Capture rate | `getMyCaptureRate` | Own counts and rate | Owner-only; no door for others or teams (DC-05) | Rate record by `captureAccessOf` | Yes, as above | `capture-rate` | TS-36 |
| Opt-in | `getCalendarMatching`, `setCalendarMatching` | Own on/off and time | Owner-only; rows never edited; R1 and the access test | Opt-in row `hub-wide`, `general` (DEC-F018-27; **no row is written while matching is not switched on**) | No (not restricted or ring-fenced, so these rows are outside the access log: for the security lead with DEC-F018-27) | `calendar-matching` | TS-11, TS-14, TS-25, TS-48 |
| Tick settings | `getCaptureSettings` | The interval and whether matching is switched on; no record | Capture right | — | No | `capture-settings` | TS-47 |
| Matching run | `runCalendarMatching` | Counts only | Owner-only; own calendar; decision re-read | — | Yes, as above | — (write door) | TS-12, TS-25 |
| Outlook add-in pane | `saveToCaptureInbox` | Outcome line only | Capture right; own mailbox | Item by `captureAccessOf` | No record returned | — (write door) | TS-04, TS-05, TS-34 |
| Teams tab | the web app | As the browser; nothing without a hub token | F-004 sign-in; same doors | — | As each door | — | TS-34 |
| Scenario user actions | `save-to-hub`, `capture-session-tick` | Test only | Run as the named user (F-043 TM-05) | — | As each door | — | TS-12 |
| Support alerts | F-008 `flow.failed` | Flow, reason, time; no content, no name, no address | Inside the managed service (D20, BRU-12) | — | Event itself | — | TS-33 |
| Logs and diagnostics | backend, connectors | Request ids, outcomes; no content or note text | F-002 payload-free | — | — | — | TS-26, TS-28 |

## Assessment (Inferred, for the people who confirm)

1. Every capture read is made as the signed-in user through F-006, with `user eq me`; nothing reads wide and filters.
2. The owner-only rule sits in F-006 (CR-F018-02 A), so generic doors, search and reports also hide capture records;
   RS-21 is the mock copy, early warning only.
3. No service identity reads or writes the five capture tables; they are left out of RS-17's count.
4. Hidden people and hidden interactions look exactly like unknown ones (no oracle).
5. Restricted and ring-fenced capture reads are logged, fail closed.

## Residency

Matches `plan.md` "Processing location".

| Component | Data classes | Region | In Australia? |
|---|---|---|---|
| Capture screens, session tick | general to restricted, opinion (profile holders) | browser; loopback; hosted F-011 | Yes |
| Capture doors and domain | as above | loopback; UST Azure Australian region (F-011) | Yes |
| Capture records, interactions, documents rows (SYS-006) | general, general-personal, sensitive, restricted, opinion | Dataverse Australia geography | Yes |
| Stored attachments (SYS-004) | general, sensitive, restricted | SharePoint per catalogue | Yes |
| Mail and calendar reads (SYS-002, SYS-021) | in transit only | Outlook per catalogue (placeholder) | To confirm (F-017 OI-03, REG-002) |
| Outlook add-in page | item id, hub token | as the web app | Yes |
| office.js | none from the hub | Microsoft script host **[Confirm]** | Not applicable (DEC-F018-13) |
| Teams client | none sent | device | Not applicable |
| Pack, answer key | synthetic | repository / CI | Yes |
| Build-time writer | synthetic | outside Australia | Covered by WVR-002 |

## Conditions

- **OI-10**: the security lead approves the owner-only access-rule change (CR-F018-02) at G3.
- **F-017 OI-03 / REG-002**: SYS-002 and SYS-021 residency is not recorded; blocks sandbox use, not simulated.
- **DEC-F018-13**: office.js host, security lead. Until approved, no add-in is built.
- **DEC-F018-27**: opt-in rows labelled `hub-wide` and `general`, a departure from FR-041's labelling; security lead.
  Until a recorded yes, calendar matching is not switched on.
- **OI-10 also covers** the Dataverse ownership and role depth of the five tables (data-model §8).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/018-capture/spec.md` | G2-approved | `b7c507508356` |
| `specs/018-capture/plan.md`, `contracts/capture-bff.openapi.yaml` (1.0.0), `architecture/change-requests.md` | this stage | current hashes in `governance/packs/018-capture/G3-pack.md` §1 |
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
