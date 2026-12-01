# F-001 Implementation Notes

## How to read this change

Read `package.json` and `scripts/` first for the toolchain and root commands, then inspect the nine work areas and `tests/`. Review `pipeline/proposed/ci.yml` last for the delivery hand-off.

The important decisions are that build is a pipeline primitive, the public root commands are lint, type-check, test and local start, and no placeholder is runnable or creates infrastructure. The proposed workflow is not installed under `.github/` and no merge or branch rule is applied.
