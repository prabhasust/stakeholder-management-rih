# ADR-F024-07 — Open and Download through the hub; "Edit in Microsoft 365" is a navigation, not a direct call

**Status**: Proposed (G3); the "not a direct call" reading is for the security lead (DEC-F024-08). **Owner**: architect;
security lead. **Source**: FR-015, FR-016; FS-INT-05, FS-ACC-08, FS-DOC-03, FS D12; NFR-INT-06, NFR-SEC-A10,
NFR-SEC-A11; IA-01; research R-08.

## Context
Opening must apply the hub's access check and log restricted reads. Co-authoring is Microsoft 365's own feature and
needs the file opened in place with the user's own sign-in; the hub must make no copy or lock.

## Decision
- Open and Download: `openDocumentContent` (backend reads the record as the user, logs a restricted read first, then
  CON-05 `downloadDocument` as the user; bytes sent with CSP `sandbox`, `nosniff`, `no-store`; nothing kept).
- Edit in Microsoft 365: `getDocument` returns `editAddress` (the file's own `webUrl` with `?web=1&action=edit`) only
  for docx, xlsx, pptx and only when F-006 allows `edit`, **and only when the stored `url` is `https` on the SharePoint
  host of the configured tenant (else `null`)**. The browser navigates to it in a new tab, the link carrying
  `rel="noopener noreferrer"`. The web app calls no
  Microsoft API, holds no token for it and receives no data; SharePoint signs the user in and enforces folder
  permissions. This is therefore not a direct call (IA-01 would rule one out: sensitive and ring-fenced data). It is
  listed in the plan's direct-call table with this reason.

## Consequences
FS-ACC-08 logging for reads through the hub; reads inside Microsoft 365 after navigation are in Microsoft 365's audit
(F-008 CON-12 read). Co-authoring evidence comes from the sandbox (NFR-INT-11).

## Alternatives
Redirect "Open" to SharePoint (no hub log); hand the browser the pre-authenticated download address (leaves the access
check; F-007 forbids keeping it); a direct Graph call from the web app (ruled out by IA-01).
