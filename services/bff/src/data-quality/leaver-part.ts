// F-031 (FR-015): the three parts of a record a leaver can still hold. It sits in a file of its own so that the lists and the leaver
// handover can both name it without importing each other (a circular dependency, which the dependency rule refuses).

/** What a leaver still holds of a record: its steward, its current primary owner or its current secondary owner. */
export type LeaverPart = "steward" | "primary-owner" | "secondary-owner";
