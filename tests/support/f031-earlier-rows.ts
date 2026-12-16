// F-031 (CR-F031-02 option 1) added one column to earlier seed rows: the steward of an issue or a position.
// The "earlier rows are unchanged" guards leave that column out and compare everything else exactly.
// Why a helper: the guards compare with an old commit, so they must be told which additions are approved.

type Form = Record<string, unknown>;

const F031_ADDED_COLUMNS = ["_srih_steward_value", "srih_steward"];

export function withoutF031Changes(form: Form | undefined): Form | undefined {
  if (!form) return form;
  const copy: Form = { ...form };
  for (const column of F031_ADDED_COLUMNS) delete copy[column];
  return copy;
}

/** Drops the F-031 columns from every nested object of a value (for answer-key and seed comparisons). */
export function withoutF031ColumnsDeep(value: unknown): unknown {
  return JSON.parse(JSON.stringify(value, (name, inner) => (F031_ADDED_COLUMNS.includes(name) ? undefined : inner)));
}
