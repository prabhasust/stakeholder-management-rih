# F-031 — what a person must run in sandbox mode (T122)

**Needs input.** Mock results are early warning, never proof. Nothing below has been run; each check is for the named person. The agent does not sign in to any tenant.

| Check | What to prove | Command or place | Who runs it |
|---|---|---|---|
| TS-02 | The record store contract fields (`srih_steward`, `srih_confirmedon`, `srih_lastrecertifiedon`) behave in the real store | sandbox run of the F-031 record-store contract suite against the UST tenant | Test lead, with the platform owner |
| TS-03 | Door access: only the data steward and the S&E lead reach the data quality doors, and ring-fence scope holds | sandbox run of `tests/security/data-quality` against the UST tenant | Security lead |
| Owner-only choice | `srih_digestchoice` is readable and writable only by its owner, in the real store | sandbox read and write as two different test users | Platform owner (F-005 and F-034 owners) |
| `modifiedon` | `modifiedon` is set on every write to the row and on no other (OI-F031-05) | sandbox write, then read back the audit columns | Platform owner |
| RS-18 widening | RS-18's widening works against the directory-sync identity's role (OI-F014-04) | sandbox run with the directory-sync identity | F-014 owner |
| D14 | The D14 confirmation (OI-F031-04) | person decision, then record it | Compliance owner |

OI-F031-02 (the no-user role) stays open with DEC-F031-01. Nothing in this build reads with no user.

## Sources used

| Path | Version | Hash |
|---|---|---|
| `specs/031-data-quality-stewardship-and/tasks.md` (T122) | G4 text | not computed |
