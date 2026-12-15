# Ring-fencing and residency assessment (D14) — F-024

**Ready for review.** Drafted by the agent (read-only skill); the **compliance owner and security lead confirm**
(OI-F024-01). Mock evidence is early warning only (NFR-INT-11).

## Surfaces added (each in `DOCUMENT_SURFACES`, the probe and both canary sweeps)

| Surface | How the one access rule applies | Test |
|---|---|---|
| Documents tab (rows, `total`, filter values, title search) on person, organisation, interaction, commitment, risk; route-only for issue and position | the record read as the user first (404 one body); documents, links and people read as the user; counts over returned rows; held moves left out | TS-03, TS-04, TS-16 |
| Document page (highlights, details, labels, linked records, linked people, actions) | the document read as the user; every linked record and person read as the user, hidden not shown, named or counted; `storedWith` null when the parent is hidden | TS-18 |
| History | entries naming a hidden record or person left out and not counted | TS-23 |
| Open and Download (content) | decided before bytes; restricted read logged first, fail closed | TS-19 |
| `editAddress` | only after F-006 `edit`; SharePoint enforces the folder with the user's own sign-in | TS-20 |
| Settings read | configuration view only; no business record | TS-12 |
| Incoming-link landing (assistant, View source, capture, documents sections, direct) | the page's own decision; one 404 body | TS-17, TS-04 |
| Links (records and people) | same scope and sensitivity only; a link never grants access | TS-13, TS-14 |
| Cascade | documents follow their parent only (CR-F024-02 A); "being moved" shows nothing from the old folder | TS-24 |

Fail closed: a missing setting refuses uploads; a missing `labelState` reads as "Label not applied"; an unreadable
sensitivity is treated as restricted by F-006 (P7); a missing class grants nothing (CR-F024-02 B).

## Residency

| Component | Data classes | Location | In Australia? |
|---|---|---|---|
| Document screens, doors | general, general-personal; file bytes pass through in memory only | browser and backend on loopback; hosted by F-011 in Australia | Yes (local) |
| SharePoint (SYS-004) via CON-05 | general, sensitive, restricted | the client's tenant; SharePoint per catalogue; tenant residency checked by a person (SIM-TEN) | As approved (REG-002) |
| Purview labels (SYS-010) via CON-12 | general (ids) | the client's tenant | As approved |
| Dataverse (SYS-006) via CON-08 | general, general-personal | the client's environment | As approved |
| Pack, generated files, answer key | synthetic | repository and CI as approved at F-001 | As approved |

No new region, service, SaaS or model.

## Sources used

As `plan.md` "Sources used".
