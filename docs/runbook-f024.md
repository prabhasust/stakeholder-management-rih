# Run book: F-024 Documents and correspondence

For the person supporting the hub. Simulated mode only so far; a person runs the sandbox checks
(`specs/024-documents-and-correspondence/sandbox-handoff.md`).

## Finding out what happened

| Question | Where to look |
|---|---|
| A user reports a failed upload, change or link | Ask for the time. Every document reply carries an `X-Request-Id`; the backend log line with that id names the door, the outcome and the duration. It never holds a title, a file name, file content or its base64 (T032) |
| Why was someone refused, or told "not found"? | F-006's **access log**, by request id: refusals, restricted reads and every change. A hidden document and a missing one give the same 404 on purpose (FS-ACC-04) |
| Who uploaded, changed, linked, handed over, soft deleted or archived a document, and when? | The **History** section of the document's page (the `listDocumentHistory` door). History rows are written in the same change set as the change and are never changed or deleted (RS-26) |
| Was the file stored twice after a retry? | No: an upload repeats under its upload id and answers `already_stored` (M-26). The history shows one `uploaded` row |
| A document shows "Label not applied" | The labels could not be set when it was stored (labels service down, throttled or over F-008's monthly cap). A user who may update the document presses "Try the label again" on its page; a success writes a `label-retried` history row. The count of documents in this state is for F-033 to report: each is a document row whose `labelState` is `not_applied` |
| A file "can't be found" (M-22) | The record is there but the document store no longer has the file. Ask the responsible person named in the message; the hub never deletes a file |

## No new metric or alert

F-024 adds none. It has no queue, no schedule, no background work and no new component: every door is one request that
answers the user at once, so F-001's request logging and health checks already show a failure, and F-006 and F-008 own
the access log and the label service's own counts. The one thing a person may want to watch, documents with labels not
applied, is a count over stored rows, which F-033 reports.

## Settings an administrator holds

- Three settings rows: the document types, the allowed file types and the retention label for each kind of record.
  They are read through `getDocumentSettings` and changed through `changeDocumentSetting` (an administrator, once per
  key and version). The screens are F-034.
- With no document types set, uploads are refused with M-11; with no retention label for a kind of record, uploads to
  that kind are refused with M-10.
- In sandbox, the backend needs the tenant's SharePoint host (the optional `sharePointTenantHost` backend service, T084)
  before "Edit in Microsoft 365" is offered; without it the action is hidden for everyone.

## Rollback

In the order of `plan.md` ("Cost, run and support impact"):

1. Revert the merge commits of CR-F024-05 and CR-F024-06 first.
2. Then revert CR-F024-03.
3. Then revert CR-F024-01, CR-F024-02 and CR-F024-04, with the rest of the F-024 merge commits.
4. Run `npm run generate` to rebuild the pack version that came before F-024's, and its seeds.

No data migration in simulated mode: the new columns and tables hold only F-024 rows. There is no cloud resource or
tenant change to undo. Files uploaded in a sandbox stay in SharePoint; a person removes them if wanted.
