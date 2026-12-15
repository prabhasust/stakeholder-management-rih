// What F-022 (pack 2.31.0) changes in the rows an earlier feature wrote, so the earlier-row-unchanged checks can leave out
// exactly that and nothing else (CR-F022-08). F-022 turns the placeholder positions and their versions into real position
// statements: it changes the columns named below on a position and on a position version, and no other column of any row.
// A check still compares every other column of those rows, and every column of every other row, in full.

type Form = Record<string, unknown>;

const POSITION_COLUMNS = ["srih_positiontype", "srih_status", "srih_audience", "_srih_currentapprovedversion_value"];
const VERSION_COLUMNS = ["srih_status", "srih_locked", "srih_proposedtitle", "srih_proposedtype", "srih_authors", "srih_audience", "srih_submissionnumber"];

/** The form with the columns F-022 changed taken out; a form of any other table is returned as it is. */
export function withoutF022Changes<T extends Form | undefined>(form: T): T {
  if (form === undefined) return form;
  const set = form["@srih.entitySet"];
  const columns = set === "srih_positions" ? POSITION_COLUMNS : set === "srih_positionversions" ? VERSION_COLUMNS : [];
  if (columns.length === 0) return form;
  return Object.fromEntries(Object.entries(form).filter(([name]) => !columns.includes(name))) as T;
}
