// F-033: the operations of contracts/migration-bff.openapi.yaml that no task has built yet. T015 registered all 24 and each
// answered 501; the door inventory (tests/system/door-inventory.test.ts) lets exactly these through. Each door task removes
// its operation from this list, so the list only shrinks. All 24 are built (T095), so it is empty, and
// tests/system/migration-doors.test.ts fails if a door is added here again.
export const MIGRATION_DOORS_NOT_BUILT: readonly string[] = [];
