// The one checksum of a load (DEC-F042-05). CON-24, the load gateway and the warehouse mock all call this, so a load
// reconciles only when the rows the hub sent and the rows the warehouse holds are the same rows with the same values.
import { createHash } from "node:crypto";

/** JSON text with every object's keys in sorted order, so key order never changes the hash. */
function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, inner]) => inner !== undefined)
      .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0));
    return `{${entries.map(([key, inner]) => `${JSON.stringify(key)}:${canonicalJson(inner)}`).join(",")}}`;
  }
  return JSON.stringify(value);
}

/**
 * SHA-256 (hex) over the rows sorted by `sourceRecordId`, each as canonical JSON, joined with a newline.
 * The same rows in another order, or with keys in another order, give the same hash; one changed value gives another.
 */
export function loadChecksum(rows: ReadonlyArray<{ sourceRecordId: string }>): string {
  const lines = [...rows]
    .sort((left, right) => (left.sourceRecordId < right.sourceRecordId ? -1 : left.sourceRecordId > right.sourceRecordId ? 1 : 0))
    .map(canonicalJson);
  return createHash("sha256").update(lines.join("\n")).digest("hex");
}
