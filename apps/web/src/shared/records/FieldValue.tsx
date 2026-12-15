// One field of a record as the user may see it (F-013 FR-019, FR-036, FR-037): a masked field shows MaskedValue (the
// value never reached the browser), an empty field says "Not set", a date shows as "27 Nov 2026" in Canberra time, and
// anything else is shown as text. Never as markup: React escapes the text, so a value that looks like markup stays text.
import { MaskedValue } from "../components/MaskedValue";
import { formatDate } from "../format/date-time";
import type { RecordView } from "./records-client";

/** How a field's value is written on screen. */
export type FieldKind = "text" | "date";

export const NOT_SET = "Not set";

/** The value of `field` in `record` as the screen shows it. */
export function FieldValue({ record, field, kind = "text" }: { record: Pick<RecordView, "fields" | "maskedFields" | "referenceNames">; field: string; kind?: FieldKind }) {
  if (record.maskedFields.includes(field)) return <MaskedValue />;
  // F-034 CR-15: the current name of a code or lookup, marked when the value is retired. Without an entry the stored value shows.
  const named = record.referenceNames?.[field as keyof NonNullable<RecordView["referenceNames"]>];
  if (named !== undefined) return <span>{named.retired ? `${named.name} (Retired)` : named.name}</span>;
  const value = record.fields[field];
  if (value === null || value === undefined || value === "") return <span>{NOT_SET}</span>;
  if (kind === "date" && typeof value === "string") return <span>{dateOrText(value)}</span>;
  return <span>{String(value)}</span>;
}

// A stored value that is not a date is shown as it is rather than breaking the page.
function dateOrText(value: string): string {
  try {
    return formatDate(value);
  } catch {
    return value;
  }
}
