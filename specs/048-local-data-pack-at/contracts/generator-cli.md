# Contract — Generator, reconciliation and local-start commands

**Feature:** F-048. **Requirements:** FR-001 to FR-020, NFR-001. **Status:** Proposal for G3.

These are command-line interfaces run by a person or the build pipeline on one machine. There is no
network interface, so there is no HTTP authentication, no 401 or 403 and no rate limit. Access is the
operating-system and repository access of the person running the command. Refusals are exit codes with
a reason code on standard error.

## 1. Generate the pack

```text
npx tsx data/synthetic/generate-pack.ts --fixed-seed <seed> --config <file> --output <folder>
    [--office-holder-list <file> --list-date <YYYY-MM-DD> [--max-list-age-days <n>]]
```

`npm run generate` runs it with `--fixed-seed 2026-12-01 --config data/synthetic/config/pack.json --output data/synthetic/generated` (unchanged from F-003).

| Argument | Rule |
|---|---|
| `--fixed-seed` | Required; 1 to 64 characters |
| `--config` | Required; a pack configuration file (`packKind: "local"`) |
| `--output` | Required. With the test list: any folder (the committed build uses `data/synthetic/generated`). With a supplied list: must be outside every git checkout |
| `--office-holder-list` | Optional. If absent, the committed test list is used. If present, `--list-date` is required |
| `--list-date` | Required with a supplied list; a valid calendar date, not after the day the build runs |
| `--max-list-age-days` | Optional, with a supplied list only; an integer 1 to 3650. The age the data designer sets (FR-019, decision D-G3-2). Default 365 (decided at G3, DEC-18). A list dated more than this many days before the build day gives a warning (see below) |

There is no argument, setting or environment variable that marks a pack cleared for a client showcase (FR-017).

**Outputs** (test list): `<output>/pack.json`, `<output>/plants.json`, `<output>/name-screen-report.md`,
`<output>/canonical-hashes.json`, `data/synthetic/seeds/sys-*.json` (24 files) and
`data/synthetic/answer-key/*.json`.

**Outputs** (supplied list): the same files, but every one under `<output>`, seeds in `<output>/seeds/` and
the answer key in `<output>/answer-key/`. Nothing is written inside the checkout.

Every output is built in memory first. Files are written only after every check has passed. A refused or
failed build writes nothing and leaves earlier outputs as they were.

**Standard output:** one line on success, `Generated <packId> <packVersion>: <n> government people, <n> Evoenergy accounts, <n> interactions; list: <listKind>; not cleared for a client showcase`. No name is printed.

**Warning** (standard error, exit code unchanged): `supplied-list-old <list-date> age-days <n>` when the list date is more
than `--max-list-age-days` (default 365) days before the day the build runs. It gives a date and an age and never a
name. It is not written to any output file, so builds with the same inputs stay identical (FR-004).

**Supplied-list report:** a build with a supplied list writes one total of rejections (`rejectedTotal`) and no count for
each reason or form, in the pack record and in the report (FR-018, decision D-G3-5).

**Exit codes and refusals**

| Exit | Code on standard error | When | Requirement |
|---|---|---|---|
| 0 | - | Pack written | FR-001 |
| 1 | `supplied-list-in-pipeline` | A supplied list is given and any of `CI`, `GITHUB_ACTIONS` or `TF_BUILD` is set to a non-empty value | FR-015, FR-020; D-Q7 |
| 1 | `supplied-list-inside-checkout` | The list's real path is inside a git checkout. The check resolves symbolic links first (`fs.realpath`), then looks for a `.git` entry in every ancestor of the real path, so a link from outside into a checkout is refused | FR-015, FR-020; D-Q11 |
| 1 | `output-inside-checkout` | A supplied list is given and `--output` is inside a git checkout (real path, links resolved first) | FR-014, FR-015; A-03 |
| 1 | `supplied-list-missing`, `supplied-list-unreadable`, `supplied-list-empty`, `supplied-list-line-invalid line <n>` | See `office-holder-list-format.md` | FR-020 |
| 1 | `list-date-missing`, `list-date-invalid` | `--list-date` absent or not a valid past date | FR-019 |
| 2 | `usage --max-list-age-days` | The value is not an integer from 1 to 3650, or it is given with no supplied list | FR-019 |
| 1 | `test-list-marker-missing` | The committed test list lacks its marker | FR-014 |
| 1 | `person-could-not-be-named <personId>` | 25 candidates rejected for one person | FR-012 |
| 1 | `pack-check-failed <check>` | An internal pack check failed (for example a canary outside its item) | FR-002 |
| 1 | `unexpected-error` | Any other error. With a supplied list, no message or stack trace is printed | FR-015 |
| 2 | `usage <argument>` | A required argument is missing or malformed | - |

`person-could-not-be-named <personId>` prints the pack's own identifier for the invented person (for example `GOV-017`).
That identifier names no real person and quotes nothing from the list, so FR-012's "which person" is met without
breaking FR-015. The refusal writes nothing and leaves earlier outputs as they were.

The checks run in the order of this table, so a pipeline refusal happens before the list path is touched.
No refusal falls back to the test list (FR-020).

## 2. Reconcile the pack

```text
npx tsx data/synthetic/reconcile-local-pack.ts --pack <folder> --seeds <folder>
    --required-values <file> [--json]
```

`npm run reconcile` runs it with `--pack data/synthetic/generated --seeds data/synthetic/seeds --required-values data/synthetic/reconciliation/local-required-values.json`.

- Reads targets only from `--required-values` (FR-005).
- Prints one line per value, `<valueId> <outcome> required <target or range> found <found>`, or the JSON of `reconciliation-result.schema.json` with `--json`.
- Exit 0 when the overall outcome is `pass`, 1 when it is `fail`, 2 on a usage error or an unreadable input.

## 3. Start locally and smoke test

```text
npx tsx scripts/start-local.ts [--smoke]
```

`npm run start:local` (unchanged) starts the mock-control service and keeps running. With `--smoke`, it
starts the service on a free loopback port, runs the hub placeholders, creates one isolated mock run for
each of the 24 seeds through the F-002 run manager, checks each run is ready, prints
`local-start: smoke seeds=<n> elapsedMs=<ms> result=<success|failure>`, stops and exits 0 on success or 1 on
failure (NFR-001). It makes no non-loopback network connection.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `data/synthetic/generate-pack.ts` | F-003 | `45e011b2b4d5` |
| `package.json` | F-003 | `ba49df9f2c24` |
