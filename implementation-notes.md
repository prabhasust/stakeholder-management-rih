# F-002 Implementation Notes

## Plan documents updated

- `specs/002-connector-framework-and-mock/quickstart.md`
- `specs/002-connector-framework-and-mock/ring-fencing-residency.md`
- `specs/002-connector-framework-and-mock/architecture/architecture.md`
- `specs/002-connector-framework-and-mock/test-strategy.md`
- `specs/002-connector-framework-and-mock/threat-model.md`

## How to read this change

Read `connectors/shared/` first for caller-facing behavior, then
`mocks/shared/` for in-memory run state and mock control, then
`tests/` for executable evidence. The two decisions worth a second look are
the payload-free diagnostic boundary and the live-mode refusal guard.
