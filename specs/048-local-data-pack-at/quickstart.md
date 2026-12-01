# F-048 Quickstart Validation

Runnable checks that prove the feature end to end. Commands are in `contracts/generator-cli.md`; expected values
are in the table of required values and `test-strategy.md`.

## Prerequisites

- Node.js 24.18.0 and npm 11.16.0; `npm ci` done.
- No tenant, credential or network access to Microsoft is needed.
- G3 decisions DEC-01 to DEC-04 recorded (content, contract, routing, counts). DEC-01, DEC-04, DEC-05 and DEC-13 to DEC-17 are decided in `review/plan-feedback-1.md`; DEC-02 and DEC-03 are accepted there too.
- Before a task writes any name list, phrase bank or other static content, the base branch carries the WVR-002 text that names F-048 (DEC-01).

## 1. Build and check the committed Local pack (test list)

1. `npm run generate`. Expect one line ending `list: test list; not cleared for a client showcase`, and exit 0.
2. `npm run validate`. Expect `Pack validation passed`.
3. `npm run reconcile`. Expect every value `pass` (the Evoenergy count `reported`), and exit 0.
4. Open `data/synthetic/generated/name-screen-report.md`. Expect:
   - kind of list `test list` and mark `screened against a test list only`;
   - at least one rejection each for exact, partial and collision;
   - a `GOV-` and an `EVO-` person among the rejections.
5. Run `git status --porcelain data/synthetic`. Expect no change after a second `npm run generate` (FR-004).

## 2. Reconciliation catches drift

Copy `data/synthetic/reconciliation/local-required-values.json` to a temporary folder. Change `V-INTERACTIONS` from
150 to 170, then run:

`npx tsx data/synthetic/reconcile-local-pack.ts --pack data/synthetic/generated --seeds data/synthetic/seeds --required-values <copy>`

Expect exit 1 and the line `V-INTERACTIONS fail required 170 (allowed 162 to 178) found 150 - outside the allowed range`. Restore the value; expect exit 0.

## 3. Supplied-list refusals (no real list needed)

| Run | Expect |
|---|---|
| `CI=true npx tsx data/synthetic/generate-pack.ts … --office-holder-list /tmp/x.csv --list-date 2026-11-30` | exit 1, `supplied-list-in-pipeline`, nothing written |
| A list path inside this checkout | exit 1, `supplied-list-inside-checkout` |
| A path that does not exist, outside the checkout | exit 1, `supplied-list-missing`; no fallback to the test list |
| A symbolic link made outside the checkout that points to a list inside it | exit 1, `supplied-list-inside-checkout` |
| A stand-in list dated more than a year ago | exit 0 with `supplied-list-old <date> age-days 365` on standard error; no name in it |

## 4. Supplied list with an invented stand-in

Run `npx vitest run tests/integration/supplied-list-build.test.ts tests/security/supplied-list-leak.test.ts`. Expect pass:

- the output folder records `supplied list` with a date and identifier;
- no stand-in name or rejected candidate appears in any output, console, temporary folder or the working tree.

## 5. Start locally

`npx tsx scripts/start-local.ts --smoke`. Expect `local-start: smoke seeds=24 elapsedMs=<under 300000> result=success`
and exit 0.

## 6. The five checks

`npm run build`, `npm test`, `npm run lint`, `npm run type-check`, `npx vitest run tests/security`, all exit 0.

## Sources used

| Path | Version | SHA-256 (12) |
|---|---|---|
| `specs/048-local-data-pack-at/spec.md` | Plan feedback 1 | `f53cef76efd6` |
| `package.json` | F-003 | `ba49df9f2c24` |
