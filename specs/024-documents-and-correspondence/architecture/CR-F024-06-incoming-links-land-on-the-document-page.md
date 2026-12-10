# CR-F024-06 — Incoming links land on the document page

**Status**: Proposed (G3; DEC-F024-10). **Owning features**: F-016 (View source), F-014 (documents section), F-018
(attachment card). F-019 and F-028 are **unchanged**: their address `/documents/{driveId}/{itemId}` (DEC-F019-09,
**Observed** `answer-view.ts:105-108`) is the page address. **Source**: FR-017; FS-INT-05, FS-ASK-02, FS-ACC-04;
research R-07.

## Changes
- F-016 `services/bff/src/interactions/source-view.ts` (**Observed** :93 `openUrl: openUrlOf(webUrl)`): for a document
  source, `openUrl` becomes the hub path `/documents/{driveId}/{itemId}`; the web panel opens it in the app.
  `interaction-bff.openapi.yaml` `SourceView.openUrl` description follows (the type is unchanged).
- F-014 `register-facts.ts` documents artefact fields add `driveId`, `driveItemId`; `LinkedRecordsSection` rows for
  documents link to the page.
- F-018 `AttachmentStatusSection.tsx`: a stored attachment links to the page.

## Rule kept
A user who may not open the document gets F-024's one 404 body on the page; no earlier surface shows more than it did.

## Tests
TS-17 (each incoming link: page for an allowed user, the one not-found answer for any other).

## Rollback
Revert; View source opens SharePoint again and the sections show unlinked titles.
