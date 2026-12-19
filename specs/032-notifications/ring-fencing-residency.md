# Ring-fencing and residency assessment (D14) — F-032

**Ready for review.** Drafted by the agent; the compliance owner and the security lead decide. Spec governance flag
"adds a surface where a record can be seen": Yes (DC-05).

## 1. Surfaces

Added to `tests/security/ring-fencing-surfaces.ts` as `NOTIFICATION_SURFACES`, `builtBy: "F-032"` (FR-041; the file's
own note says notifications are added by the feature that builds them).

| Surface id | Door / place | Rule applied | Test |
|---|---|---|---|
| `notifications-list` | `listMyNotifications` (header control) | own rows only (RS-48); each record read as the viewer at every read; unreadable rows dropped without trace | T-RF-02, T-RF-08, T-LIST-01 |
| `notifications-count` | `countMyUnreadNotifications` (header badge) | counts readable unread rows only | T-RF-08, T-LIST-01 |
| `notification-choices` | `getMyNotificationChoices`, `saveMyNotificationChoices` | own rows only (RS-51); holds no record | T-LIST-03, T-LIST-04 |
| `notification-mark-read` | `markNotificationRead`, `markAllNotificationsRead` | own row and readable record, else the one 404 | T-LIST-02 |
| `notification-teams` | Teams message by CON-04 | kind in words and the list link only; `restricted` or ring-fenced → no message (`teamsAllowed` `no`) | T-RF-03, T-RF-09, T-RF-12, T-RF-13 |
| `notification-raise` | rows made in F-014, F-022, F-023 changes | recipient must be a hub user and may open the record now | T-RF-01, T-RF-02, T-ESC-04 |
| `notification-capture-summary` | capture summary item | F-018 `countNewItems` as the viewer | T-CAP-02 |

Probe doors (F-043 `door-registry.ts`, record doors): `notifications-list`, `notifications-count`,
`notification-choices`, run by `npm run probe` for each seeded user (P10).

## 2. Leak checks

- **Read as the viewer**: the list never trusts a stored decision; access is decided at each read (DC-05).
- **Teams allowed**: set at raise from sensitivity and scope (`teamsAllowedFor`); set to `no` by the scope-change
  action in its own transaction (RS-50); the job claims only `yes` rows (RS-49). Window: see `threat-model.md` T-02.
- **Ring-fenced scopes**: setting `notification.ringFencedScopes`, default `["retail-facing"]` (**Proposal**, A-07,
  OI-F032-RESTRICTED). An unreadable value treats every scope as ring-fenced (P7).
- **Plants**: the CON-04 access plant's value never appears in the Teams mock's request log; the plant's record makes an
  in-hub entry only for its permitted viewer (T-MCK-09, SC-010).
- **Administrators**: no right on others' rows; run history holds counts (T-RF-10).
- **Fail closed**: an unreadable hub-user list refuses every recipient (F-012); a missing table class grants nothing
  (CR-F032-02 adds the two classes).

## 3. Where the data goes

| Component | Data classes | Where | In Australia? |
|---|---|---|---|
| Header control, profile section | general, general-personal | browser; hosted by F-011 | Yes (local now) |
| Notification doors, `raise.ts` | general, general-personal | backend, loopback; hosted F-011 (LIC-007) | Yes |
| `srih_notification`, `srih_notificationchoice` | general, general-personal | SYS-006 Dataverse (records mock in simulated mode) | Yes (catalogue SYS-006) |
| `notification-send` job | general, general-personal | background service, loopback; hosted F-011 | Yes |
| CON-04 | general + recipient id (OI-02) in transit | backend process | Yes |
| SYS-003 Teams (sandbox) | general | catalogue `residency: <confirm tenant location; must be Australia>` | **Not recorded (OI-03)**: CON-04 refuses to be enabled outside simulated mode until it is `Australia` (FR-026, P-05) |
| Teams mock | synthetic | loopback 3455, workstation or CI | Yes (no hub data) |
| Pack generator, seed, answer key | synthetic | repository | Yes |
| Build-time content writer | synthetic only, if used | WVR-002 | Outside Australia, no hub data; not used by this plan's seed (fixed wording by script) |

## 4. Findings

1. OI-03 blocks sandbox use of CON-04, not simulated work.
2. OI-F032-RESTRICTED decides the ring-fenced scope list.
3. Simulated evidence is early warning; real row security on the two tables is a sandbox check by a person.

## 5. Decision (compliance owner only)

Not decided.

## Sources used

As `plan.md` "Sources used".
