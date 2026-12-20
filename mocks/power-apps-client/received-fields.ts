// The received-fields record of the app client mock (APC-03, FR-025): of each reply, the names and the classes of the
// fields that came back, and how many records. Never a value: a test can prove what the door returned without the mock
// keeping any of it.

export interface ReceivedFields {
  itemCount: number;
  /** The distinct names of the properties of the returned records, sorted. */
  fieldNames: string[];
  /** The distinct classes of those fields, sorted; `classOf` decides, and says "unclassified" for a name it does not know. */
  dataClasses: string[];
}

export const NO_FIELDS: ReceivedFields = { itemCount: 0, fieldNames: [], dataClasses: [] };

/** Reads the records of an app-action reply body; a body that holds none gives no fields. */
export function receivedFieldsOf(body: unknown, classOf: (fieldName: string) => string): ReceivedFields {
  const items = typeof body === "object" && body !== null && Array.isArray((body as { items?: unknown }).items) ? (body as { items: unknown[] }).items : [];
  const names = new Set<string>();
  for (const item of items) {
    if (typeof item === "object" && item !== null) for (const name of Object.keys(item)) names.add(name);
  }
  const fieldNames = [...names].sort();
  return { itemCount: items.length, fieldNames, dataClasses: [...new Set(fieldNames.map(classOf))].sort() };
}
