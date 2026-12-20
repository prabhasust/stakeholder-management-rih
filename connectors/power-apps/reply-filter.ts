// CON-20's reply filter (data-model section 3.3, PAR-01 to PAR-06). A Power App is a second client of the same read, so what
// the web app would show this user is the most it may get; the filter only narrows. It is pure: it reads nothing, keeps
// nothing and counts nothing. The BFF gives it the field-to-class map (built from the canonical model, so this module
// imports no package), the ring-fenced scopes now, and the catalogue entry now.
import { recordedLocationIsAustralia, type CatalogueEntry } from "../shared/catalogue-entry";

/** One record as the web app's own read returned it for this user, flattened to field names and values. */
export interface AppRecord {
  scope: string;
  sensitivity: string;
  fields: Record<string, unknown>;
  /** The fields the web app masked for this user. */
  maskedFields: readonly string[];
}

export interface AppReplyInput {
  records: readonly AppRecord[];
  /** Field name to data class. A name missing here has an unknown class. */
  fieldClasses: Readonly<Record<string, string>>;
  ringFencedScopes: readonly string[];
  catalogueEntry: CatalogueEntry;
}

export interface AppReplyResult {
  items: Record<string, unknown>[];
  heldBack: "no_class_approved" | "location_not_approved" | null;
}

/** Classes that never leave through a Power App, whatever the catalogue approves (PAR-02, FR-006, FR-013). */
const NEVER_PASSED_ON = new Set(["restricted", "opinion"]);

export function filterAppReply(input: AppReplyInput): AppReplyResult {
  const { catalogueEntry } = input;
  // A location not recorded as Australia holds everything back first; a placeholder is never taken for Australia.
  if (!recordedLocationIsAustralia(catalogueEntry.residency)) return { items: [], heldBack: "location_not_approved" };
  const approved = new Set(catalogueEntry.dataClasses.filter((dataClass) => !NEVER_PASSED_ON.has(dataClass)));
  if (approved.size === 0) return { items: [], heldBack: "no_class_approved" };

  const items: Record<string, unknown>[] = [];
  for (const record of input.records) {
    // PAR-01: a restricted record, a ring-fenced record and a record with no scope are left out whole.
    if (record.sensitivity === "restricted" || record.scope === "" || input.ringFencedScopes.includes(record.scope)) continue;
    const kept: Record<string, unknown> = {};
    for (const [name, value] of Object.entries(record.fields)) {
      if (record.maskedFields.includes(name)) continue; // PAR-03
      const dataClass = Object.hasOwn(input.fieldClasses, name) ? input.fieldClasses[name] : undefined;
      if (dataClass === undefined) continue; // PAR-04: an unknown class is not passed on
      if (NEVER_PASSED_ON.has(dataClass) || !approved.has(dataClass)) continue; // PAR-02, PAR-05
      kept[name] = value;
    }
    // PAR-06: a record with nothing left is not returned.
    if (Object.keys(kept).length > 0) items.push(kept);
  }
  return { items, heldBack: null };
}
