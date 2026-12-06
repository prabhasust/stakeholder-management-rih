# Ring-fencing and residency assessment (D14): F-051

**Needs input** (compliance owner confirms). Read-only assessment for the new surfaces in the spec's governance flags.

## Surfaces where a record can be seen

| Surface | How a record reaches it | Same access rule? | Test |
|---|---|---|---|
| Quick-view drawer | F-013 record door (`?fields=`) or F-014 `view=card`, as the user | Yes: F-006 decision, masking, one 404 body, access log for restricted records, fails closed | TS-11, TS-20 (added to `tests/security/ring-fencing-surfaces.ts` with grant and refusal) |
| Feed card and its preview text | Supplied by the owning feature (F-016, F-018, F-035) from its own door; in F-051 only the style-guide sample | Yes once composed: the family shows only what it is given; preview text excludes masked and opinion fields | TS-12, TS-20 (feed card added to the surfaces with grant and refusal using a test door) |
| Home card rows | `load()` of the registering feature's own door, as the user | Yes: Home has no data path of its own (ADR-F051-01) | TS-08 |
| Command bar "This record" and "Create" | `allowedActions` and MyAccess, from existing doors | Yes: offered from the server's answer; door decides again | TS-13, TS-20 |
| Related list | F-013 list door as the user | Yes: count is rows returned | TS-11 |
| Header controls (Ask, capture count) | Registered by F-028 and F-018 later | Theirs to assess | — |

No surface reads a store directly, caches a record beyond the page, or logs record content. The trust strip on each surface shows sensitivity and who can see the record as words (F-050 ADR-F050-02). No ring-fence code reaches the browser.

## Residency

No new region, service, store or processing location. The web app and backend run where F-011 places them, in Australia. Pack, sample and answer key are synthetic and stay on developer workstations and CI.

## Proposal for the compliance owner

Confirm: REG-001 applies to the new surfaces and is met by the rows above; REG-003 (opinion fields) is met by masking and `feedPreviewText`. Due at G3 (OI-F051-04).

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/051-design-system-families-for/spec.md` | G2-approved | `e8e1218eda3d` |
| `specs/050-design-system-and-modern/architecture/ADR-F050-02-trust-facts-worked-out-by-the-backend.md` | F-050 | `fbc0fd5de29e` |
