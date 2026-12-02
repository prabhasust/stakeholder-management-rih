# Contract — Office-holder list file format

**Feature:** F-048. **Requirements:** FR-009, FR-014, FR-015, FR-019, FR-020. **Status:** Proposal for G3.

One format serves both kinds of list, so the build has one reader (`data/synthetic/office-holder-list.ts`).

## 1. File

- UTF-8 text, LF or CRLF line ends. Maximum file size 5 MiB; maximum 20,000 entries; maximum line length 512 characters (**Proposal P-PL-07**). A file over any limit is refused as `supplied-list-unreadable` (supplied list) or fails the build (test list).
- Lines starting with `#` are comments. Blank lines are ignored.
- The first non-comment line is the header, exactly `name,organisation`.
- Each further line is one entry: `name` (required, 1 to 200 characters after trimming), then `organisation` (optional; may be empty).
- A field that contains a comma is wrapped in double quotes. A double quote inside a quoted field is written twice. No other escaping exists.
- `organisation` is read and counted but **never used for matching** (decision D-Q5). An entry with an empty `organisation` is counted in `entriesWithNoOrganisation` (decision D-Q12).

## 2. The test list (committed)

- Path: `tests/fixtures/name-screening/test-office-holder-list.csv`.
- Line 1 must be exactly: `# INVENTED TEST DATA - NOT REAL OFFICE-HOLDERS. Every name is invented. Used only by the F-048 screening tests.` A test list without this line fails the build with `test-list-marker-missing` (FR-014).
- Every entry's `organisation` is the one fictional test-only organisation named in `tests/fixtures/name-screening/README.md`. It is never an SDS §4.2 organisation, never Evoenergy, and never one of the pack's organisations (decision D-Q13). A test fails if any entry names an `officialName` or `shortName` from `data/synthetic/organisations/organisations.json`.
- It holds at least one entry for: an exact match; each of the four partial-match forms of FR-010; and each collision kind of FR-011. Every entry names the fictional organisation, with no exception, as FR-014 requires. The D-Q12 count of entries with no organisation is tested on an in-memory list inside the unit test (TS-09), never in the committed list, so `entriesWithNoOrganisation` is 0 for the committed pack.
- Companion files in the same folder: `short-forms.json` (FR-010 form 4), `honorifics.json` (normalisation) and `screening-probes.json` (the planned first candidates that make the build hit every case; see `plan.md` §Name screening).

## 3. A supplied list (never committed)

- Given with `--office-holder-list <path>` and `--list-date <YYYY-MM-DD>` (see `generator-cli.md`).
- The file must be outside every git checkout. The build resolves symbolic links first, then refuses the list if any ancestor folder of the file's real path holds a `.git` entry (`supplied-list-inside-checkout`, decision D-Q11). A link from outside a checkout to a file inside one is refused.
- A stand-in list that an automated test makes at run time is a supplied list in every way: same reader, same guards, never committed (decision D-G3-1).
- It has no marker line. If it holds the test-list marker it is still treated as a supplied list: the marker is read as a comment and gives it no special standing.
- An entry whose name equals a pack organisation's name is screened like any other name. The organisation column is never used for matching, so there is no special case.
- It is read once into memory. The build writes no copy anywhere and prints none of its content (FR-015).
- Errors give a reason code and, for a bad line, the line number only, never the line's content (FR-020).

## 4. Errors

| Code | When | Output |
|---|---|---|
| `supplied-list-missing` | The path does not exist | Code only |
| `supplied-list-unreadable` | Not a regular file, cannot be read, not UTF-8, or over a size limit | Code only |
| `supplied-list-empty` | No entry after the header | Code only |
| `supplied-list-line-invalid` | Header wrong, a line has the wrong number of fields, bad quoting or an empty name | Code and line number |
| `test-list-marker-missing` | The committed test list lacks its marker line | Code only |

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `governance/baseline/synthetic-data-spec.md` | v1.3 | `dcb73641ab2f` |
