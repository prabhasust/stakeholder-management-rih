# CR-F031-06 — F-016 and F-018: `confirmedOn` is set on every path that confirms an interaction

**Status**: Proposed; approver the architect (F-016 and F-018 owner under WVR-001) (DEC-F031-06). **Owner features**:
F-016, F-018 (merged). Additive. **ADR**: ADR-F031-02.

## Change

- `services/bff/src/api/interaction-write-doors.ts` `confirmInteractionDoor`: the update that sets `status: "confirmed"`
  also sets `confirmedOn` to now (**Observed**: the write at line 461).
- `services/bff/src/interactions/confirmed-write.ts` `confirmedInteractionWrites`: a create with `status: "confirmed"`
  also sets `confirmedOn` (F-018 capture confirm and any create already confirmed).
- The F-016 interaction contract's views may show `confirmedOn` read-only (optional; no door takes it as input). Any
  user write that names `confirmedOn` is refused as an undeclared property (RDC conventions).
- A one-line check in `tests/system/door-inventory.test.ts` style: every write that sets `status: "confirmed"` in the
  backend also sets `confirmedOn` (a static test over the write builders).

## Not changed

Who may confirm, what confirm checks, the activity entries, F-020's AI suggestion log.

**Evidence**: TS-22.
