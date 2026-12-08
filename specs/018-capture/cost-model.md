# Cost model (D13) — F-018 Capture

**Ready for review (G3).** No price is invented. Finance confirms the accounting class. Cost owner: **product owner**
(`cost-owner` in `governance/standards/licence-consumption-register.yaml` 2.7.0).

## Build

Engineering effort only (the pair and the coding agent), within the feature's planned tasks. No purchase.

## Run (this build)

**Zero**, because:

- no new licence: the Outlook add-in and the Teams app use the existing Microsoft 365 licences (LIC-001; SIM v1.5 §4.2);
- no new Azure resource: capture runs in the existing backend-for-frontend; hosting is F-011's (LIC-007, LIC-008);
- no premium connector and no Power Platform flow;
- no AI usage (Q4; F-020 adds AI);
- no new SaaS product or service; office.js is served free by Microsoft as part of Outlook;
- in this build it runs only on workstations and CI with synthetic data.

## Three years

| Line | Year 1 | Year 2 | Year 3 | Reason |
|---|---|---|---|---|
| Licences | 0 | 0 | 0 | Existing M365 licences (LIC-001) |
| Azure hosting increment | 0 | 0 | 0 | Existing backend; F-011 sizes hosting; load measured at F-036 |
| Dataverse storage (4 small tables, capture items) | 0 | 0 | 0 | Within the existing Dataverse capacity (rows hold references and short text only); confirmed at F-036 with year-3 volumes |
| SharePoint storage (attachments) | 0 | 0 | 0 | Within the existing tenant storage; letters are documents the hub stores anyway |
| AI | 0 | 0 | 0 | No AI in F-018 |
| Support | 0 | 0 | 0 | Alerts through F-008's existing route |

**Proposed class** (finance confirms): build — feature development; run — none new.

## Usage caps that keep calls low

- Session tick every 10 minutes (setting 5 to 15; DEC-F018-02).
- At most 20 pages of 100 events and 20 re-reads per matching run (DEC-F018-03).
- At most 10 attachment attempts per request, ≥ 10 minutes apart per file; hourly after 8 while a service is
  unavailable; other failures stop at 8 (DEC-F018-06).

## What would change cost

- OI-05 option B (a stored delegated grant for background matching) would add background compute and a token store.
- F-036's load results could change hosting size (F-011).
- A Teams JavaScript library (DEC-F018-14) adds no charge.

## Rollback cost

Engineering effort to revert the merge and regenerate pack 2.12.0; no data migration and no cloud resource to remove.
