// What F-022 (pack 2.31.0) changes in the rows an earlier feature wrote, so the earlier-row-unchanged checks can leave out
// exactly that and nothing else (CR-F022-08). F-022 turns the placeholder positions and their versions into real position
// statements: it changes the columns named below on a position and on a position version, and no other column of any row.
// A check still compares every other column of those rows, and every column of every other row, in full.

type Form = Record<string, unknown>;

// Pr feedback 4, ruling 1: only the type and status of the six placeholder positions (PACK-POS-001 to 006) change. The seven
// placeholder versions (PACK-PVR-001 to 007) are exactly as before, so no version column is left out.
const POSITION_COLUMNS = ["srih_positiontype", "srih_status"];
const VERSION_COLUMNS: string[] = [];

/** The id of an interaction, issue, position or version that F-022 adds to the records seed (rows 60001 and up). */
export const F022_ROW_ID = /^5eed00\d\d-0000-4000-8000-0000000600\d\d$/;

/**
 * The interaction answer key with the values F-022's own interactions change taken out (T086). F-022 adds interactions
 * (ids 60001 and up), so earlier cases of the key legitimately gain: the people offered as a filter choice, the entries a
 * date filter returns, the start of a default date window, and a page break. Those four values are removed from both
 * sides of the earlier-key comparison; every other value of every earlier case is still compared.
 */
export function withoutF022InteractionEffects(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(withoutF022InteractionEffects);
  if (typeof value !== "object" || value === null) return value;
  const copy: Record<string, unknown> = {};
  for (const [name, inner] of Object.entries(value)) {
    if (name === "pageBreaksAt25" || name === "entryIds") continue;
    if (name === "choices" && typeof inner === "object" && inner !== null) {
      const { people: _people, ...rest } = inner as Record<string, unknown>;
      copy[name] = withoutF022InteractionEffects(rest);
    } else if (name === "filters" && typeof inner === "object" && inner !== null && !Array.isArray(inner)) {
      const { from: _from, ...rest } = inner as Record<string, unknown>;
      copy[name] = withoutF022InteractionEffects(rest);
    } else copy[name] = withoutF022InteractionEffects(inner);
  }
  return copy;
}

/** The form with the columns F-022 changed taken out; a form of any other table is returned as it is. */
export function withoutF022Changes<T extends Form | undefined>(form: T): T {
  if (form === undefined) return form;
  const set = form["@srih.entitySet"];
  const columns = set === "srih_positions" ? POSITION_COLUMNS : set === "srih_positionversions" ? VERSION_COLUMNS : [];
  if (columns.length === 0) return form;
  return Object.fromEntries(Object.entries(form).filter(([name]) => !columns.includes(name))) as T;
}
