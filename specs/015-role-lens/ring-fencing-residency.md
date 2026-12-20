# Ring-fencing and residency assessment (D14): Role lens (F-015)

**Status**: draft for the compliance owner and security lead at G3. Every surface where a record can now be seen,
filtered or counted.

## Surfaces

| Surface | What can be seen | Scope and sensitivity rule | Second check | In the ring-fencing pack, probe, canary sweep? |
|---|---|---|---|---|
| LS-01, LS-03 `listLinkedRecords` | linked commitments, issues, risks, documents and counts, by role | records and links read as the user (F-006, RS-03, RS-09) | F-006 per row, as F-014 today | yes / yes / yes (CR-F015-04) |
| LS-02, LS-04, LS-08 `getTimeline` + `lens` | interactions by role | as F-016 (RS-20 drafts) | as F-016 | yes / yes / yes |
| LS-05 `listRemovedInteractions` + lens | removed interactions by role | as F-016 (right holders, in scope) | as F-016 | yes / yes / yes |
| LS-06, LS-07 `listRecords` and `searchRecords` + lens | issues, commitments by role (simulated only) | as F-013 | as F-013 | yes / yes / yes |
| Scope or sensitivity change of a person or an interaction | who may read a suggestion row afterwards | RS-31 re-applied by the action to rows whose target or person moves | real action: security lead review (DEC-F015-03) | mock: TS-27; real store by a person in sandbox |
| `getRoleLensChoices` | role names; retired roles held by a visible link | reference data; retired roles checked through visible links | — | probe yes |
| `listRoleSuggestions`, form rows | suggested person and role on the user's own draft | draft owner only; person must open; RS-31 | backend reads the person as the user | yes / yes / yes |
| Confirm refusal | one sentence; one yes or no from the store | as the user; no name, count, id | access log entry per question | yes (TS-11) |
| `srih_aisuggestion` in the store (every reader: screens, routes, reports, exports, AI sources) | the suggested person and role | **RS-31** (stricter of interaction and person; hidden with another user's draft) | real store: security lead review (DEC-F015-03) | mock yes; real store by a person in sandbox |

**Retail-facing and Network**: a Network user choosing any role sees no Retail-facing record, canary or count
(Story 2 sc. 3; TS-18). A record whose only link in the role is hidden is not listed for that role (RL-HIDDEN-ONLY-LINK;
TS-08).

**Totals**: every count is worked out after the lens over visible rows; "All contexts" equals the unfiltered list; the
difference between the two never depends on a hidden link (T-02).

## Residency

| Component | Where it runs | In Australia? |
|---|---|---|
| Lens component and form rows | browser; web app hosted per F-011 | Yes (local in this build) |
| New and changed doors | backend-for-frontend, loopback; hosted per F-011 | Yes (local) |
| CON-08, records mock | loopback; Dataverse per the integration catalogue (SYS-006) | Yes |
| Pack, answer key | build-time, repository | n/a (synthetic) |

No new region, service, SaaS product or AI model.

## Open

- RS-31 in the real store and the second hidden-links answer: security lead review before build (DEC-F015-02,
  DEC-F015-03); sandbox proof by a person.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `governance/standards/data-classification-privacy-standard.md` | 2.4.0 | `d4356d34f448` |
| `governance/semantics/integration-catalogue.yaml` | v2.7.0 | `1b2e5801a998` |
