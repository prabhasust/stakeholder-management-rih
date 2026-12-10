# Connector specifications impact (D11) — F-016

**Ready for review.** F-016 adds no backend and no connector. It uses four existing connectors, each with its mock.
Live is refused by all of them (decision 2).

| Connector | System | Mock exists? | F-016 use | Change | Specification to update |
|---|---|---|---|---|---|
| CON-08 | SYS-006 Dataverse | Yes (records mock) | interactions, links, topics, setting: list, read, change sets, restore, as the user | CR-F016-01 parts A to F; mock RS-05, RS-07, RS-12 amended, RS-20 new | `connectors/record-store/` README and port; `mocks/record-store/SPEC.md` |
| CON-02 | SYS-002 Outlook mail | Yes (mail mock) | `readSavedMessage` for "View source" and to check a pasted email, as the user, own mailbox | none | none (first route over the existing gateway) |
| CON-03 | SYS-021 Outlook calendar | Yes (calendar mock) | `readEventOpenedByUser` (proposed) for "View source" and a pasted event | CR-F016-06 (DEC-F016-09) | `specs/017-outlook-mail-and-calendar/connector-specifications/CON-03.md` and the mock rules |
| CON-05 | SYS-004 SharePoint | Yes (documents mock) | `listFolders`, `listDocuments`, `readDocumentDetails` as the user | none | none |

**Graph scopes**: no new scope. `Mail.Read` and `Calendars.Read` (delegated) and `Files.ReadWrite.All` (delegated)
are already in `governance/standards/graph-permission-register.yaml` as `proposed` for F-017 and F-007; F-016 adds a use
to each, which the register's owner records (OI-F016-08; human-owned file).

**Service identities**: none used by F-016.

**Sandbox**: a person runs the CR-F016-01 and CR-F016-06 contract suites in sandbox (OI-F016-01, OI-F016-02); "View
source" in sandbox needs F-017's on-behalf-of gap closed (OI-F017-03).

## Sources used

As `plan.md` "Sources used".
