// Reads one value out of an event's `detail` (key=value pairs joined by ";", data-model.md section 3).
// The alert rules use it; the mock has already refused any detail that is not in this grammar.

/** The value for `key`, or undefined when the detail does not carry it. */
export function detailValue(detail: string, key: string): string | undefined {
  for (const pair of detail.split(";")) {
    const separator = pair.indexOf("=");
    if (separator > 0 && pair.slice(0, separator) === key) return pair.slice(separator + 1);
  }
  return undefined;
}
