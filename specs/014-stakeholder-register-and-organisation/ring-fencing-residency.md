# Ring-fencing and residency assessment (D14) — F-014

**Ready for review** (drafted by the agent; the compliance owner and security lead decide). FR-020 requires this
assessment to confirm, before G3, that the hidden-level rule and the duplicate warning reveal nothing under FS-ACC-03
and FS-ACC-04 (G2 decision 2). The agent's assessment is below; it is a draft for the people who confirm it, not a
confirmation.

## Surfaces added (each joins `tests/security/ring-fencing-surfaces.ts` with `builtBy: "F-014"`)

| Surface | Door | Rule applied | Check |
|---|---|---|---|
| Stakeholder list, filters, totals, cards, last contact | `listStakeholders` | F-006 read sequence; counts over visible rows | TS-03, TS-04, TS-05 |
| Search | `searchStakeholders` | same; count = visible hits of the page; no `nextCursor` after a dropped hit | TS-04, TS-05 |
| Person page, Roles seen, linked lists | `getPersonRecord` | links and artefacts read as the user; drafts and hidden left out | TS-06, TS-20, TS-05 |
| Organisation page, roll-up | `getOrganisationRecord` | over visible people and units only | TS-07, TS-05 |
| Tree, parent field | `getOrganisationTree`, every `OrganisationRef` | ADR-F014-04 | TS-24 |
| People list | `listOrganisationPeople` | visible people of visible units | TS-24 |
| History (raw, class `security`) | `getStakeholderHistory` | SRIH Compliance Reviewer only (F-006 `view` on class `report`, CR-F014-06 part B); every business role refused at the role step before any record is read (DEC-F014-13) | TS-15, TS-25 |
| Earlier owners, earlier name | `getPersonRecord`, `getOrganisationRecord` | ended assignments and `earlierName` at their own classes, on a record the user may open | TS-15, TS-25 |
| Duplicate warning | `checkDuplicates` | the user's reads only; same reply without a visible match; a hidden input id treated as unknown | TS-12 |
| Organisation ids in requests | `checkDuplicates`, `createPerson`, `updatePerson`, `createOrganisation`, `updateOrganisation`, `listStakeholders` | read as the user first; hidden = unknown, one reply for both (data-model §4) | TS-12, TS-24 |
| Owner picker | `listStakeholders`/`searchStakeholders` with `personType=internal` | internal people only (hub-wide, general); `hubUser` on their cards only | TS-21 |
| Reference values | `listReferenceValues` | configuration view, hub-wide general | TS-29 |
| Internal people | every person door | `hub-wide`, `general`, readable by every role holder; never changeable by a user (CR-F014-04) | TS-31, TS-14 |
| F-013 generic doors (changed) | `listRecords`, `getRecord`, `searchRecords` | CR-F014-05 part A | TS-24 |

## FR-020 and the duplicate warning under FS-ACC-03 and FS-ACC-04 (draft confirmation)

1. Every organisation row the backend uses for a tree, parent, people list or top organisation comes from a read
   **as the user**; a row the user may not open is never read, so it cannot be returned, named or counted. The raw
   change history is not shown to business users at all (DEC-F014-13).
2. The backend can hold the identifier of a hidden organisation in two ways: (a) a raw `parentOrganisation` or
   `organisation` value on a visible row; `visible-organisation.ts` replaces it before any reply, and TS-24 scans
   every reply body for hidden ids; (b) **an id sent in a request** (the duplicate check, person create and update,
   organisation create and move, the list filter), which a caller may have learnt elsewhere. Every such id is first
   read as the user and a hidden id is treated exactly like an unknown id: no hierarchy query and no "same
   organisation" matching is run on it, the duplicate reply is identical to an unknown id's, and the write doors
   answer 400 naming the field with one body for hidden and missing (data-model §4; threats T-03, T-19; TS-12,
   TS-24). (Corrected under plan feedback 1 item 2: the earlier text said (a) was the only way.)
3. Views carry no depth, level number or count; `TreeView` is ancestors (adjacent, visible) plus nested visible
   children, so its shape is the same as for a hierarchy with the hidden level removed (TS-24 compares both).
4. "Top organisation" for the duplicate rule is the visible top, so a same-name pair whose only shared ancestor is
   hidden gives no warning (FR-030 item 5 case; TS-12), and a hidden match gives a reply identical to no match.
5. Open dependency: points 1 and 3 rely on the store's hierarchy queries returning visible ancestors above a hidden
   row (OI-F014-01). **One fallback, the most restrictive:** until a person confirms that in sandbox, the connector
   refuses the hierarchy queries outside simulated mode, so the tree and duplicate doors answer 503 with the standard
   body and any other organisation reference the user may not open is `null`. Nothing reveals and nothing
   under-reports as if it were the truth. If the operators do not trim as assumed, that stays so and R-07 is reopened
   before G5 (CR-F014-01, ADR-F014-04, OI-F014-01).
6. Residual: duplicate-check timing (threat T-04). Proposed as accepted by the agent (DEC-F014-08); not accepted by
   plan feedback 1. It is the security lead's call: open item OI-F014-09, due before G5.

**Agent assessment (Inferred)**: with points 1 to 5 built and tested, the rule and the warning reveal nothing under
FS-ACC-03 and FS-ACC-04, apart from the timing residual of point 6.

**Confirmation (FR-020) is not given by this document or by the plan decision.** It is the compliance owner's and
the security lead's, recorded as open item **OI-F014-10**, due before G5 (plan feedback 1 item 16). The confirmation
should be recorded after reading points 2 and 5 as corrected here.

## Residency

| Component | Data classes | Where (simulated) | Hosted | In Australia? |
|---|---|---|---|---|
| Register screens | general, general-personal, public | developer browser, loopback | F-011 | Yes |
| Register doors, sync (backend) | as above; history class security (compliance reviewer only) | loopback | F-011 (hosting region decided there; P9 requires Australia) | Yes (local); hosted per F-011 |
| CON-08, records mock | as above | loopback | Dataverse per catalogue (Australia) | Yes per catalogue |
| CON-01, identity mock | general-personal | loopback | Entra ID: SYS-001 residency is a placeholder in the catalogue (REG-002, compliance owner) | To confirm (REG-002) |
| Pack, seeds, answer key | synthetic | repository, CI runner | — | As approved at F-001 |

No new region, service, SaaS product or model.
