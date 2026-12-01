# G5 Implementation Review Pack — F-002

**Ready for review**

## Summary

F-002 adds the shared TypeScript connector framework and mock framework.
The implementation is simulated/local only; no backend-specific connector,
live target, real credential or shared mock host is included.

## How to read this change

Read `connectors/shared/` for shared call behavior, then `mocks/shared/` for
isolated mock runs and control, then `tests/` for executable evidence.

## Evidence

- Build: passed
- Test: 40 tests passed across 25 files
- Lint: passed
- Type check: passed
- Residency check: passed with 12 existing unrecorded catalogue locations
- Graph scope check: passed
- Traceability: passed, no requirement or task gaps
- Loopback startup: verified on 127.0.0.1

## Remaining human actions

Human code-owner review is required before G5. Shared-host selection,
sandbox/live certification and client release approval remain out of scope.
