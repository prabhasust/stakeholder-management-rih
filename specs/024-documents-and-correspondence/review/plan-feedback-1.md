# plan gate feedback #1

G3 (plan) returned for one revision for F-024 by the coordinator agent (claude-coordinator), product owner delegate under DLG-001, 10 Dec 2026. Review pass 1 had 0 blocking; the coordinator makes the two security hardenings below required before approval, as the most restrictive option.

Decided by the product owner as security lead in chat on 10 Dec 2026, about 11:45 (DEC-F024-07): no malware scanning in the hub for this build. The hub relies on the built-in malware detection of Microsoft 365 in SharePoint, serves files sandboxed, and refuses risky types. A person confirms the SharePoint scanning in sandbox mode; add it to the sandbox hand-off. Record this in the plan as decided.

Required (security, from the review):
1. editAddress: the backend returns the address only when it is https and on the SharePoint host of the configured tenant, else null. Add format uri and a pattern to the contract, require rel noopener noreferrer in document-screens-ui.md, and add a TS-20 case where a bad stored url gives editAddress null.
2. Risky file types: the allowed-list setting refuses html, htm, svg, js and other script or markup types with setting_invalid (a deny-list the administrator cannot override), and TS-11 or TS-19 opens a synthetic PDF through the real web app and records what the browser does with inline plus the sandbox header.

Also fix (Worth fixing of the review):
3. Say what happens when the same file is sent again with a different type, date or topics, and when it is sent to a second parent (the upload id rule of FR-005).
4. Upload step order: read the settings before checking type, topics and extension, so no_document_settings is raised first when there are no settings rows.
5. TS-08: the label state is applied, not labelled.
6. changeDocumentSetting: name the problem an unknown key returns, and add it to TS-12.

DEC-F024-08 (Edit in Microsoft 365 is a navigation, not a direct call) is accepted with fix 1. The metered label cost is paid by the client and capped by the F-008 setting; it is noted for the product owner as cost owner at the code gate.
